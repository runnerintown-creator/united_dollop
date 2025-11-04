# United Dollop Exam Helper

This repository provides a small, dependency-free exam helper that offers
feedback on writing samples and generates math practice tests.

## Getting started

The helper is implemented as a Python script. Ensure you have Python 3.9+
installed, then run:

```bash
python exam_helper.py --help
```

### Writing feedback

Analyse a writing sample provided on the command line:

```bash
python exam_helper.py writing "This is my essay text."
```

Alternatively, omit the sample to type or paste text interactively and end
with `Ctrl+D` (Unix/macOS) or `Ctrl+Z` then `Enter` (Windows).

### Math practice tests

Generate three math tests with 20 questions each, covering algebra,
geometry, trigonometry, π applications, spatial reasoning, and word
problems:

```bash
python exam_helper.py math
```

Pass `--seed` for repeatable question sets:

```bash
python exam_helper.py math --seed 42
```
