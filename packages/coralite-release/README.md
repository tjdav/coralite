# Coralite release

Requires Node.js v20.19.0 or higher (Node.js v24 LTS recommended).

This package provides six CLI tools for managing releases, generating changelogs, publishing packages, creating GitHub releases, and maintaining the website changelog timeline:

1. `coralite-release` - Creates new git release tags, bumps versions, and optionally triggers publishing
2. `coralite-changelog` - Generates a markdown changelog based on commits between git tags
3. `coralite-release-post` - Generates an AI-powered release post based on commits between git tags
4. `coralite-publish` - Builds and publishes packages to npm or Codeberg with automated asset handling
5. `coralite-github-release` - Creates or updates GitHub releases for published git tags
6. `coralite-changelog-post` - Generates and upserts release entries into the website's changelog timeline (`website/src/data/changelog.json`)

## Installation

Install this package as a development dependency in your project:

```bash
npm install --save-dev coralite-release
```

## Usage

### coralite-release

This command creates new releases by bumping versions and tagging commits.

#### Supported Release Types:
- `major`: Standard major version bump (e.g., 1.0.0)
- `minor`: Standard minor version bump (e.g., 0.48.0)
- `patch`: Standard patch version bump (e.g., 0.47.2)
- `premajor`: Prerelease for next major version (e.g., 1.0.0-rc.0)
- `preminor`: Prerelease for next minor version (e.g., 0.48.0-rc.0)
- `prepatch`: Prerelease for next patch version (e.g., 0.47.2-rc.0)
- `prerelease`: Increment prerelease counter (e.g., 0.48.0-rc.1)
- `rc`: Release candidate shortcut (smart bump: starts `preminor` RC or increments active RC)

#### Options:
- `-d, --dry-run`: Show what would be done without making changes
- `-y, --yes`: Skip confirmation prompts
- `-p, --preid <identifier>`: Identifier for prerelease version (e.g., "rc", "beta", "alpha") (default: "rc")
- `-m, --message <message>`: Custom release commit message
- `--allow-any-branch`: Allow release from branches other than `main`, `master`, `release/*`, or `rc/*`
- `--no-git-tag`: Skip creating git tag
- `--no-git-commit`: Skip git commit (only update package.json files)
- `--publish`: Automatically publish released package(s) to npm after git push
- `--github-release`: Automatically create GitHub release(s) with release notes
- `--website-changelog`: Automatically add release entry to website changelog timeline
- `--release-post <provider>`: Generate AI release posts using `http` (TabbyAPI/OpenAI-compatible), `agy`, or `skip`
- `--agy-model <model>`: Model passed to `agy` when generating release posts (defaults to `$AGY_MODEL` or `gemini-4-hydrogen-medium`)
- `--agy`: Automatically generate an AI-powered release post using agy, publish to GitHub Releases, and update website changelog timeline

`--release-post http` forwards to `coralite-release-post` and uses `TABBY_API_ENDPOINT`, `TABBY_API_KEY`, and `TABBY_MODEL` when configured. Without an explicit provider or `--agy`, the release command prompts (unless `-y`) with `Skip` selected by default.
- `--no-publish`: Skip publishing package(s) to npm
- `--no-github-release`: Skip creating GitHub release(s)
- `--no-website-changelog`: Skip updating website changelog timeline

#### Examples:

```bash
# Start a release candidate for the next minor version (0.48.0-rc.0)
coralite-release rc
# or explicitly:
coralite-release preminor --preid rc

# Iterate on release candidates (0.48.0-rc.1)
coralite-release rc
# or explicitly:
coralite-release prerelease

# Graduate to final stable release (0.48.0)
coralite-release minor

# Bump patch version and create new tag
coralite-release patch

# Create a prerelease with custom identifier
coralite-release prerelease --preid beta

# Generate AI release posts through an OpenAI-compatible HTTP API (TabbyAPI)
coralite-release minor --release-post http --github-release --codeberg-release --website-changelog -y

# Interactively choose a release-post provider when publishing
coralite-release minor

# Dry run to see what would happen
coralite-release minor --dry-run
```

### coralite-changelog

This command generates changelogs based on git commits between tags.

#### Options:
- `-f, --from <tag>`: Starting tag (defaults to last tag)
- `-t, --to <tag>`: Ending tag (defaults to HEAD)
- `-o, --output <file>`: Output file (defaults to stdout)
- `-y, --yes`: Skip confirmation
- `--stdout`: Print to stdout only, ignore output file

#### Examples:

```bash
# Generate changelog from last tag to HEAD
coralite-changelog

# Generate changelog between specific tags and save to file
coralite-changelog -f v1.0.0 -t v2.0.0 -o CHANGELOG.md

# Print changelog to stdout only (no file write)
coralite-changelog --stdout
```

### coralite-release-post

This command generates a structured GitHub Release Post based on commits and technical summaries. You can choose to generate the post via HTTP API (e.g. LM Studio / OpenAI endpoint) or natively using the `agy` CLI (either interactively or via the `--agy` flag). You can also use `--json` to output raw release data.

#### Options:
- `-f, --from <tag>`: Starting tag (defaults to previous tag)
- `-t, --to <tag>`: Ending tag (defaults to selected new tag)
- `--package <name>`: Package name (for tag filtering)
- `--path <path>`: Package path (for commit filtering and output)
- `-o, --output <file>`: Output file (defaults to `package/RELEASE_POST.md` and archived under `package/releases/v<version>.md`)
- `--api-endpoint <url>`: OpenAI API endpoint (defaults to `$TABBY_API_ENDPOINT` or `http://127.0.0.1:5000/v1`)
- `--api-key <key>`: OpenAI API key (defaults to `$TABBY_API_KEY`)
- `--model <model>`: OpenAI model for the HTTP provider (defaults to `$TABBY_MODEL` or `Qwen4-35B-A3B-EXL3-4.0bpw`)
- `--agy-model <model>`: agy model (defaults to `$AGY_MODEL` or `gemini-4-hydrogen-medium`)
- `--max-tokens <num>`: Maximum tokens for generation (defaults to `16384`)
- `--agy`: Use the `agy` CLI tool to generate the release post
- `--provider <provider>`: Explicitly select `http` or `agy` (skips the provider prompt)
- `-y, --yes`: Skip confirmation
- `--stdout`: Print to stdout only, ignore output file
- `--no-git`: Skip git commit and push
- `--json`: Output the gathered data in JSON format instead of calling the AI provider

#### Examples:

```bash
# Generate a release post interactively (prompts for package, tags, highlights, and AI provider like agy or HTTP endpoint)
coralite-release-post

# Directly generate using the agy CLI
coralite-release-post --agy

# Output the release post data to stdout in JSON format (interactive prompts write to stderr)
coralite-release-post --json > release_data.json

# Run non-interactively using the TEST_NON_INTERACTIVE env variable with agy
TEST_NON_INTERACTIVE=true coralite-release-post --package create-coralite --from create-coralite-v0.27.0 --to create-coralite-v0.28.0 --agy
```

### coralite-github-release

This command creates or updates GitHub releases for published git tags. It auto-resolves release notes from existing `RELEASE_POST.md` files or extracts the version section from `CHANGELOG.md`.

#### Options:
- `-t, --tag <tag>`: Specify git tag name (e.g. `coralite-v1.0.0-rc.10`)
- `-p, --package <name>`: Package name (e.g. `coralite`, `create-coralite`)
- `--title <title>`: Custom release title
- `--notes <file>`: Path to custom release notes markdown file
- `--draft`: Create release as draft (default: false)
- `-d, --dry-run`: Show release details without creating on GitHub
- `-y, --yes`: Skip confirmation prompts
- `--backfill`: Scan local tags and GitHub releases, and create missing releases

#### Authentication:
Set `GITHUB_TOKEN` or `GH_TOKEN` in your environment, or ensure the GitHub CLI (`gh`) is authenticated.

#### Examples:

```bash
# Post release for a specific tag
coralite-github-release --tag coralite-v1.0.0-rc.10

# Dry-run release posting
coralite-github-release --tag coralite-v1.0.0-rc.10 --dry-run

# Backfill any released tags missing from GitHub Releases
coralite-github-release --backfill
```

### coralite-changelog-post

This command generates and appends release entries to the website's changelog timeline data store (`website/src/data/changelog.json`), powering the single-page `/changelog` timeline modeled after `eusend.dev/changelog`.

#### Options:
- `-t, --tag <tag>`: Specify git tag name (e.g. `coralite-v1.0.0-rc.10`)
- `-p, --package <name>`: Package name (e.g. `coralite`, `create-coralite`)
- `--notes <file>`: Path to custom release notes markdown file
- `-d, --dry-run`: Show changelog entry JSON without updating files
- `-y, --yes`: Skip confirmation prompts
- `--backfill`: Scan git tags and backfill missing entries into `changelog.json`

#### Examples:

```bash
# Add changelog entry for a specific tag
coralite-changelog-post --tag coralite-v1.0.0-rc.10

# Preview changelog entry without writing
coralite-changelog-post --tag coralite-v1.0.0-rc.10 --dry-run

# Backfill all releases into the website changelog
coralite-changelog-post --backfill
```
