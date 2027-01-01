# Contributing

SajiloCloud is proprietary, so this works a little differently from open source.

## Ask first

Using, changing or contributing to the code needs written permission. Write to [Arun Neupane](mailto:arunneupane0000@gmail.com) and say what you'd like to do. Contributions become part of the project and belong to the copyright holder. See [LICENSE](LICENSE).

You don't need permission to read the code, report a bug or suggest an idea.

## Report a bug

Use the [bug form](https://github.com/arundada9000/python-home-server/issues/new/choose). The steps that lead to it matter most. For security problems, follow [SECURITY.md](SECURITY.md).

## Change the code

1. Read [Development](docs/DEVELOPMENT.md) and [Design](docs/DESIGN.md).
2. Keep the change small and about one thing.
3. Never test on real files. Development explains how to run a safe copy.
4. Run the three checks:

   ```bash
   python -m unittest discover -s tests -t .
   node tests/merge_check.mjs
   python tests/check_site.py
   ```

5. Open a pull request against `main`.

## House style

- Python: standard library first, four spaces. JavaScript: plain modules, two spaces, no build step.
- Nothing may load from the internet while the app runs.
- No browser dialogs. Use `ask`, `sheet` and `menu` from `web/js/ui.js`.
- Everything works with a keyboard, a mouse and a thumb, and with movement turned off.
- Comments say why, not what.
- Commit messages start with `feat:`, `fix:`, `docs:`, `test:`, `ci:` or `chore:`.

Answers come fastest between 1 and 3 in the morning, Nepal time.
