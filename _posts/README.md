# Writing a post

Create a file named `YYYY-MM-DD-short-title.md` in this folder. The date in the filename determines the publication date and the filename determines the URL.

```markdown
---
layout: post
title: "Your title"
thumbnail: /assets/img/blog/load.svg
thumbnail_alt: "Electricity demand rises in four steps from zero to 100 MW."
---

Write the opening here.

<!--more-->

The rest of the article goes here.
```

Omit `<!--more-->` to display the whole post in the feed. Otherwise put it on its own line between paragraphs. Set `published: false` in the front matter to keep a draft out of the build.

The two thumbnail fields are optional. Replace the example path with your image and describe it in `thumbnail_alt`, or remove both lines for a text-only post. The feed shows the image on the right. A transparent SVG about twice as wide as it is tall works well for charts. Add the full chart separately in the article if needed.

The original al-folio examples are in `_examples/posts/`.
