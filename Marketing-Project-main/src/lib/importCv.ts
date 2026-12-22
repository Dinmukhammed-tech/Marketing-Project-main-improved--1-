/** Reads a CV file in the browser. Heavy parsers are loaded only when needed. */
export async function extractCvText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    const [pdfjs, worker] = await Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const content = await (await pdf.getPage(i)).getTextContent();
      // Keep line breaks: redaction and evidence quotes work line by line.
      text += content.items
        .map((item: any) => item.str + (item.hasEOL ? "\n" : ""))
        .join("") + "\n";
    }
    if (!text.trim()) throw new Error("This PDF has no selectable text.");
    return text.trim();
  }
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value.trim();
  }
  return (await file.text()).trim();
}
