# One shared Collection, no ownership

The app serves one household (two Members). All Recipes live in a single shared Collection: every Member can read, edit and delete every Recipe, and Recipes carry no owner. We chose this over per-Member collections or sharing/permissions because the household wants to see the same recipes and the extra model would buy nothing. Concurrent edits are handled with a version check on save, not with ownership.

Adding per-Member data later (favourites, private Recipes) means introducing an owner/Member dimension into the data model and API, which is why this is recorded.
