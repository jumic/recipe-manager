variable "deploy_role_arns" {
  description = "ARN of the GitHub deploy role per account, from the RecipeManagerBootstrap stacks (DeployRoleArn output)."
  type = object({
    dev  = string
    prod = string
  })

  validation {
    condition = alltrue([
      for arn in values(var.deploy_role_arns) : can(regex("^arn:aws:iam::[0-9]{12}:role/.+$", arn))
    ])
    error_message = "Each deploy role ARN must look like arn:aws:iam::<12-digit account>:role/<name>."
  }
}

variable "aws_region" {
  description = "Region the AWS accounts deploy to."
  type        = string
  default     = "eu-central-1"
}

variable "automerge_app_client_id" {
  description = "Client ID of the GitHub App that enables auto-merge on Dependabot pull requests (not secret)."
  type        = string

  validation {
    condition     = can(regex("^Iv[0-9A-Za-z.]+$", var.automerge_app_client_id))
    error_message = "A GitHub App client ID starts with \"Iv\" (shown on the App's settings page), not the numeric App ID."
  }
}
