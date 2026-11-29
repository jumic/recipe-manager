data "github_user" "maintainer" {
  username = "jumic"
}

locals {
  # One GitHub Environment per AWS account. The bootstrap stack's deploy role
  # trusts only `repo:jumic/recipe-manager:environment:<name>`.
  environments = {
    dev = {
      deploy_role_arn   = var.deploy_role_arns.dev
      requires_approval = false
    }
    prod = {
      deploy_role_arn   = var.deploy_role_arns.prod
      requires_approval = true
    }
  }

  environment_variables = merge([
    for env, cfg in local.environments : {
      for name, value in {
        AWS_DEPLOY_ROLE_ARN = cfg.deploy_role_arn
        AWS_ACCOUNT_ID      = split(":", cfg.deploy_role_arn)[4]
        AWS_REGION          = var.aws_region
      } : "${env}/${name}" => { environment = env, name = name, value = value }
    }
  ]...)
}

resource "github_repository_environment" "this" {
  for_each = local.environments

  repository  = github_repository.this.name
  environment = each.key

  # The maintainer approves their own prod deployments, and can't skip that.
  can_admins_bypass   = !each.value.requires_approval
  prevent_self_review = false

  dynamic "reviewers" {
    for_each = each.value.requires_approval ? [1] : []
    content {
      users = [data.github_user.maintainer.id]
    }
  }
}

resource "github_actions_environment_variable" "this" {
  for_each = local.environment_variables

  repository    = github_repository.this.name
  environment   = github_repository_environment.this[each.value.environment].environment
  variable_name = each.value.name
  value         = each.value.value
}
