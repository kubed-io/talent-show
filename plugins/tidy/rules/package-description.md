---
paths: ["**/pyproject.toml", "**/server.json", "**/package.json"]
description: The one-line description is the same everywhere it is published, and at most 100 characters.
---
# The one-line description

- One string describes the project in every place that publishes one: the package's `description`, a registry's `server.json`, the container registry's short description, the repository's description. Change one, change them all.
- At most 100 characters: the shortest limit among those places binds every one of them. Count with a script.
- It says what a user gets and what the neighbours in the listing don't have. It makes no claim the code doesn't keep.
