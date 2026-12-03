# Delta Chapter New Member Companion

A small, local web chat for new Alpha Chi Omega members. It answers from a
curated set of notes based on the provided PDFs, shows the source and page, and
defers questions it cannot support. It does not call an AI service.

## Run locally

From this folder, start Python's built-in web server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000>.

## Resource coverage

The supplied PDFs do not establish Delta-specific chapter practices. Most
current answers summarize general AXO guidance; confirm local customs, dates,
and procedures with a Delta chapter officer. The BillHighway PDF names Alpha
Sigma Tau and is excluded. The Heights and Nominating Committee PDFs are not
fully searchable, so they are not used to create answers.

To add a supported answer, add a short, paraphrased entry with keywords and a
document/page citation to `faq.json`.
