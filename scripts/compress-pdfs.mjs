import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const pdfDir = path.join(process.cwd(), "public", "pdfs");

if (!fs.existsSync(pdfDir)) {
  fs.mkdirSync(pdfDir, { recursive: true });
  console.log("Created public/pdfs/ folder. Place your PDFs here and re-run.");
  process.exit(0);
}

const files = fs
  .readdirSync(pdfDir)
  .filter((f) => f.toLowerCase().endsWith(".pdf"));

if (files.length === 0) {
  console.log("No PDF files found in public/pdfs/.");
  process.exit(0);
}

function findGhostscript() {
  const candidates = ["gswin64c", "gswin32c", "gs"];
  for (const cmd of candidates) {
    try {
      execFileSync(cmd, ["--version"], { stdio: "ignore" });
      return cmd;
    } catch {
      // try next
    }
  }
  return null;
}

const gsCmd = findGhostscript();

if (!gsCmd) {
  console.log(
    "Ghostscript (gs / gswin64c) not found on PATH.\n" +
      "Install Ghostscript (or compress PDFs at https://www.ilovepdf.com/compress_pdf) before git push.\n" +
      "Current PDFs in public/pdfs/:"
  );
  for (const file of files) {
    const sizeMb = (
      fs.statSync(path.join(pdfDir, file)).size /
      (1024 * 1024)
    ).toFixed(2);
    console.log(` - ${file}: ${sizeMb} MB`);
  }
  process.exit(0);
}

for (const file of files) {
  const fullPath = path.join(pdfDir, file);
  const tmpPath = path.join(pdfDir, `.tmp-${file}`);
  const beforeSize = fs.statSync(fullPath).size;

  execFileSync(gsCmd, [
    "-sDEVICE=pdfwrite",
    "-dCompatibilityLevel=1.4",
    "-dPDFSETTINGS=/ebook",
    "-dNOPAUSE",
    "-dQUIET",
    "-dBATCH",
    `-sOutputFile=${tmpPath}`,
    fullPath,
  ]);

  const afterSize = fs.statSync(tmpPath).size;
  if (afterSize < beforeSize) {
    fs.renameSync(tmpPath, fullPath);
    const savedPct = (((beforeSize - afterSize) / beforeSize) * 100).toFixed(1);
    console.log(
      `Compressed ${file}: ${(beforeSize / 1048576).toFixed(2)} MB -> ${(
        afterSize / 1048576
      ).toFixed(2)} MB (-${savedPct}%)`
    );
  } else {
    fs.unlinkSync(tmpPath);
    console.log(
      `Skipped ${file}: already optimal (${(beforeSize / 1048576).toFixed(2)} MB)`
    );
  }
}
