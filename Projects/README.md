# Projects (how to add one)

Each project is a folder with a `project.json` file and an optional `Readme.md` (shown on the project page).

```json
{
  "title": "Project name",
  "tagline": "One sentence on what it does.",
  "status": "Live",
  "date": "2026-12-09",
  "featured": true,
  "order": 1,
  "url": "https://example.com",
  "repoUrl": "https://github.com/you/repo",
  "image": "projects/my-project.png",
  "stack": ["TypeScript", "React"],
  "highlights": ["Short bullet", "Another bullet"],
  "caseStudy": "slug-in-Solutions/CaseStudies",
  "blog": "slug-in-Blog"
}
```

Put the image in `portfolio/public/projects/`. Only `title`, `tagline` and `status` are required. Pushing to `main` publishes it.
