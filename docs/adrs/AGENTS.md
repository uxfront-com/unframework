# Architecture decisions

How to record a decision here. `README.md` beside this file holds the format, the statuses and the
index.

## Record a decision

1. Take the number after the highest one in `docs/adrs/` on `main` and in open PRs, so two PRs
   don't take the same one. This prints the numbers open PRs add:

   ```sh
   for n in $(gh pr list --state open --limit 100 --json number --jq '.[].number'); do
     gh api --paginate "repos/{owner}/{repo}/pulls/$n/files" --jq '.[] | select(.status == "added") | .filename | capture("^docs/adrs/(?<n>[0-9]{4})-").n'
   done
   ```

2. Fill in `template.md`.
3. Add a row to the index.
4. Run `pnpm exec oxfmt docs/adrs`.

Never rewrite an accepted ADR. Supersede it with a new ADR, or amend it with one.
