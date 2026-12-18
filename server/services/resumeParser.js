const pdfParse = require('pdf-parse');

const redactContactDetails = (text) => text
  .replace(/(?:https?:\/\/|www\.)\S+/gi, '[link removed]')
  .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[email removed]')
  .replace(/(?:\+?\d[\d(). -]{7,}\d)/g, '[phone removed]')
  .replace(/\s+/g, ' ')
  .trim();

const extractResumeText = async (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8 || buffer.subarray(0, 5).toString() !== '%PDF-') {
    const error = new Error('The uploaded file is not a valid PDF.');
    error.status = 400;
    throw error;
  }

  let parsed;
  try {
    parsed = await pdfParse(buffer, { max: 30 });
  } catch {
    const error = new Error('Could not read the PDF. Try exporting the resume again.');
    error.status = 400;
    throw error;
  }

  const text = redactContactDetails(parsed.text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .slice(0, 18000));

  if (text.length < 80) {
    const error = new Error('No readable text was found. Upload a text-based PDF rather than a scanned image.');
    error.status = 422;
    throw error;
  }

  return text;
};

module.exports = { extractResumeText, redactContactDetails };