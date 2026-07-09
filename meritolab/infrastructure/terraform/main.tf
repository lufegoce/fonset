# MeritoLab — Infraestructura AWS (esqueleto de referencia).
# Módulos completos por entorno en environments/{staging,production}.
# Dimensionamiento y justificación en docs/04-presupuesto-infraestructura.md.

terraform {
  required_version = ">= 1.7"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.40" }
  }
  backend "s3" {
    bucket         = "meritolab-tfstate"
    key            = "core/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "meritolab-tf-lock"
  }
}

variable "environment" { type = string } # staging | production

# --- Red ---
module "vpc" {
  source             = "terraform-aws-modules/vpc/aws"
  name               = "meritolab-${var.environment}"
  cidr               = "10.0.0.0/16"
  azs                = ["us-east-1a", "us-east-1b"]
  private_subnets    = ["10.0.1.0/24", "10.0.2.0/24"]
  public_subnets     = ["10.0.101.0/24", "10.0.102.0/24"]
  enable_nat_gateway = true
  single_nat_gateway = var.environment != "production"
}

# --- PostgreSQL: Aurora Serverless v2 (escala en picos pre-examen) ---
module "aurora" {
  source         = "terraform-aws-modules/rds-aurora/aws"
  name           = "meritolab-${var.environment}"
  engine         = "aurora-postgresql"
  engine_version = "16.4"
  serverlessv2_scaling_configuration = {
    min_capacity = var.environment == "production" ? 1.0 : 0.5
    max_capacity = var.environment == "production" ? 32.0 : 4.0
  }
  instance_class      = "db.serverless"
  instances           = { writer = {}, reader = {} }
  vpc_id              = module.vpc.vpc_id
  subnets             = module.vpc.private_subnets
  storage_encrypted   = true
  deletion_protection = var.environment == "production"
}

# --- Redis: caché, sesiones, leaderboards, pub/sub del tutor IA ---
resource "aws_elasticache_replication_group" "redis" {
  replication_group_id = "meritolab-${var.environment}"
  description          = "Cache + leaderboards + pubsub"
  engine               = "redis"
  node_type            = var.environment == "production" ? "cache.r7g.large" : "cache.t4g.small"
  num_cache_clusters   = var.environment == "production" ? 2 : 1
  subnet_group_name    = aws_elasticache_subnet_group.redis.name
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
}

resource "aws_elasticache_subnet_group" "redis" {
  name       = "meritolab-${var.environment}"
  subnet_ids = module.vpc.private_subnets
}

# --- ECS Fargate: API GraphQL con autoscaling por CPU y conexiones WS ---
resource "aws_ecs_cluster" "main" {
  name = "meritolab-${var.environment}"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_appautoscaling_target" "api" {
  service_namespace  = "ecs"
  resource_id        = "service/${aws_ecs_cluster.main.name}/meritolab-api"
  scalable_dimension = "ecs:service:DesiredCount"
  min_capacity       = var.environment == "production" ? 2 : 1
  max_capacity       = var.environment == "production" ? 40 : 4
}

resource "aws_appautoscaling_policy" "api_cpu" {
  name               = "cpu-target-60"
  service_namespace  = "ecs"
  resource_id        = aws_appautoscaling_target.api.resource_id
  scalable_dimension = aws_appautoscaling_target.api.scalable_dimension
  policy_type        = "TargetTrackingScaling"
  target_tracking_scaling_policy_configuration {
    target_value = 60
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
  }
}

# Warmup pre-examen: EventBridge Scheduler sube el mínimo de tareas 48h antes
# de cada convocatoria.exam_date (regla creada por el worker vía SDK).

# --- Lambda: servicio ML de predicción ---
resource "aws_lambda_function" "ml_predict" {
  function_name = "meritolab-ml-${var.environment}"
  package_type  = "Image"
  image_uri     = "${var.ecr_registry}/meritolab-ml:latest"
  memory_size   = 512
  timeout       = 10
  vpc_config {
    subnet_ids         = module.vpc.private_subnets
    security_group_ids = [module.vpc.default_security_group_id]
  }
}

variable "ecr_registry" { type = string }

# --- OpenSearch (búsqueda de preguntas), S3, CloudFront+WAF, SageMaker ---
# Definidos en módulos separados: modules/search, modules/cdn, modules/llm.
