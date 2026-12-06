# One-page field app guides (students and mentors)

Source of `help/field-apps-students.*` and `help/field-apps-mentors.*` (made 6 Dec 2026).
Edit the HTML, then rebuild with headless Chrome from this folder:

```bash
for f in student-guide mentor-guide; do
  google-chrome --headless=new --no-pdf-header-footer --print-to-pdf=$f.pdf "file://$PWD/$f.html"
  google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=1.5 --window-size=794,1123 --screenshot=$f.png "file://$PWD/$f.html"
done
```
Copy the PDFs to `help/field-apps-*.pdf` and the PNGs (saved as JPG) to `help/field-apps-*.jpg`.
Each guide must stay ONE A4 page. If a button name changes in the apps, change it here too.
