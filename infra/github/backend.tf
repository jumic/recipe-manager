# Partial configuration: the bucket and region live in the prod account and are
# passed at init time, e.g. `terraform init -backend-config=prod.s3.tfbackend`
# (gitignored, see ADR-0005 and ADR-0008).
terraform {
  backend "s3" {
    key          = "github/terraform.tfstate"
    encrypt      = true
    use_lockfile = true
  }
}
