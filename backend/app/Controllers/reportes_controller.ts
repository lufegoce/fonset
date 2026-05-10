import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import ExcelJS from 'exceljs'

export default class ReportesController {
  async rendicionCuentas({ request, response }: HttpContext) {
    const { organismo, vigencia } = request.qs()

    const query = db.from('proy_proyectos as p')
      .join('organismos as o', 'o.id', 'p.organismo_id')
      .join('vigencias_fiscales as vf', 'vf.id', 'p.vigencia_id')
      .select(
        'p.id', 'p.nombre', 'p.numero_radicado', 'p.estado',
        'p.valor_solicitado', 'p.valor_viabilizado', 'p.valor_contratado',
        'p.fecha_radicacion', 'o.nombre as organismo', 'vf.anio as vigencia'
      )
      .where('p.estado', '!=', 'BORRADOR')
      .orderBy('p.fecha_radicacion', 'desc')

    if (organismo) query.where('p.organismo_id', organismo)
    if (vigencia) query.where('p.vigencia_id', vigencia)

    const proyectos = await query

    const metricas = {
      totalProyectos: proyectos.length,
      totalSolicitado: proyectos.reduce((a, p) => a + Number(p.valor_solicitado), 0),
      totalViabilizado: proyectos.reduce((a, p) => a + Number(p.valor_viabilizado ?? 0), 0),
      totalContratado: proyectos.reduce((a, p) => a + Number(p.valor_contratado ?? 0), 0),
      porEstado: proyectos.reduce((acc: any, p) => {
        acc[p.estado] = (acc[p.estado] ?? 0) + 1
        return acc
      }, {}),
    }

    return response.ok({ metricas, proyectos })
  }

  async exportExcel({ request, response }: HttpContext) {
    const { organismo, vigencia } = request.qs()

    const query = db.from('proy_proyectos as p')
      .join('organismos as o', 'o.id', 'p.organismo_id')
      .join('vigencias_fiscales as vf', 'vf.id', 'p.vigencia_id')
      .select(
        'p.numero_radicado', 'p.nombre', 'o.nombre as organismo',
        'p.estado', 'p.valor_solicitado', 'p.valor_viabilizado',
        'p.valor_contratado', 'p.fecha_radicacion', 'vf.anio as vigencia'
      )
      .where('p.estado', '!=', 'BORRADOR')

    if (organismo) query.where('p.organismo_id', organismo)
    if (vigencia) query.where('p.vigencia_id', vigencia)

    const datos = await query

    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'FONSET - Secretaría de Seguridad Medellín'

    const sheet = workbook.addWorksheet('Rendición de Cuentas FONSET')

    sheet.columns = [
      { header: 'N° Radicado', key: 'numero_radicado', width: 18 },
      { header: 'Nombre del Proyecto', key: 'nombre', width: 45 },
      { header: 'Organismo', key: 'organismo', width: 35 },
      { header: 'Estado', key: 'estado', width: 18 },
      { header: 'Valor Solicitado', key: 'valor_solicitado', width: 20, style: { numFmt: '#,##0' } },
      { header: 'Valor Viabilizado', key: 'valor_viabilizado', width: 20, style: { numFmt: '#,##0' } },
      { header: 'Valor Contratado', key: 'valor_contratado', width: 20, style: { numFmt: '#,##0' } },
      { header: 'Fecha Radicación', key: 'fecha_radicacion', width: 18 },
      { header: 'Vigencia', key: 'vigencia', width: 12 },
    ]

    // Encabezado institucional
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF185FA5' } }

    datos.forEach((d) => sheet.addRow(d))

    // Fila de totales
    const lastRow = sheet.lastRow!.number + 1
    sheet.getCell(`A${lastRow}`).value = 'TOTALES'
    sheet.getCell(`A${lastRow}`).font = { bold: true }
    sheet.getCell(`E${lastRow}`).value = { formula: `SUM(E2:E${lastRow - 1})` }
    sheet.getCell(`F${lastRow}`).value = { formula: `SUM(F2:F${lastRow - 1})` }
    sheet.getCell(`G${lastRow}`).value = { formula: `SUM(G2:G${lastRow - 1})` }

    response.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    response.header('Content-Disposition', `attachment; filename="fonset_reporte_${Date.now()}.xlsx"`)

    const buffer = await workbook.xlsx.writeBuffer()
    return response.send(buffer)
  }

  async exportPdf({ request, response }: HttpContext) {
    // PDF simple en texto (en producción usar Puppeteer con Docker)
    const { organismo, vigencia } = request.qs()

    let query = db.from('proy_proyectos as p')
      .join('organismos as o', 'o.id', 'p.organismo_id')
      .select('p.numero_radicado', 'p.nombre', 'o.nombre as organismo', 'p.estado', 'p.valor_solicitado')
      .where('p.estado', '!=', 'BORRADOR')
    if (organismo) query = query.where('p.organismo_id', organismo)
    if (vigencia) query = query.where('p.vigencia_id', vigencia)
    const datos = await query

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Reporte FONSET</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 12px; }
          h1 { color: #185FA5; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #185FA5; color: white; padding: 8px; text-align: left; }
          td { padding: 6px 8px; border-bottom: 1px solid #E5E7EB; }
          tr:nth-child(even) { background: #F9FAFB; }
        </style>
      </head>
      <body>
        <h1>Reporte FONSET — Secretaría de Seguridad Medellín</h1>
        <p>Generado: ${new Date().toLocaleString('es-CO')}</p>
        <table>
          <thead>
            <tr><th>Radicado</th><th>Proyecto</th><th>Organismo</th><th>Estado</th><th>Valor Solicitado</th></tr>
          </thead>
          <tbody>
            ${datos.map((d: any) => `
              <tr>
                <td>${d.numero_radicado ?? '-'}</td>
                <td>${d.nombre}</td>
                <td>${d.organismo}</td>
                <td>${d.estado}</td>
                <td>$ ${Number(d.valor_solicitado).toLocaleString('es-CO')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `

    response.header('Content-Type', 'text/html; charset=utf-8')
    response.header('Content-Disposition', `attachment; filename="fonset_reporte_${Date.now()}.html"`)
    return response.send(html)
  }
}
