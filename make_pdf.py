from pathlib import Path


def pdf_text(text):
    # PDF에서 특별한 의미가 있는 문자를 이스케이프합니다.
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


title = "My First PDF"
body = "This document was created with Python."
watermark = "DRAFT"

# PDF 좌표의 원점은 페이지의 왼쪽 아래입니다.
# 워터마크를 먼저 그려서 본문 뒤에 배치합니다.
content = f"""q
0.88 g
BT /F1 80 Tf 0.707 0.707 -0.707 0.707 198 300 Tm ({pdf_text(watermark)}) Tj ET
Q
BT /F1 24 Tf 72 750 Td ({pdf_text(title)}) Tj ET
BT /F1 12 Tf 72 712 Td ({pdf_text(body)}) Tj ET
""".encode("ascii")

objects = [
    b"<< /Type /Catalog /Pages 2 0 R >>",
    b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    (
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
        b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>"
    ),
    b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    f"<< /Length {len(content)} >>\nstream\n".encode("ascii")
    + content
    + b"endstream",
]

pdf = bytearray(b"%PDF-1.4\n")
offsets = []

for number, obj in enumerate(objects, start=1):
    offsets.append(len(pdf))
    pdf.extend(f"{number} 0 obj\n".encode("ascii"))
    pdf.extend(obj)
    pdf.extend(b"\nendobj\n")

xref_offset = len(pdf)
pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
pdf.extend(b"0000000000 65535 f \n")

for offset in offsets:
    pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))

pdf.extend(
    f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
    f"startxref\n{xref_offset}\n%%EOF\n".encode("ascii")
)

output = Path(__file__).resolve().with_name("example.pdf")
output.write_bytes(pdf)
print("PDF 저장 완료:", output)