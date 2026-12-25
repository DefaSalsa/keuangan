//! Pembuat PDF sederhana: tiap gambar PNG menjadi satu halaman A4 penuh (sama seperti buildPdf di Exporter.kt).

use flate2::{write::ZlibEncoder, Compression};
use std::io::{Cursor, Write};

pub struct Img {
    pub w: u32,
    pub h: u32,
    pub rgb: Vec<u8>,
}

/// Dekode PNG ke RGB 8-bit. Piksel transparan dicampur ke latar putih.
pub fn decode_png(bytes: &[u8]) -> Result<Img, String> {
    let mut dec = png::Decoder::new(Cursor::new(bytes));
    dec.set_transformations(png::Transformations::EXPAND | png::Transformations::STRIP_16);
    let mut rd = dec.read_info().map_err(|e| format!("PNG tidak valid: {e}"))?;
    let mut buf = vec![0u8; rd.output_buffer_size()];
    let info = rd.next_frame(&mut buf).map_err(|e| format!("PNG tidak valid: {e}"))?;
    let data = &buf[..info.buffer_size()];
    let blend = |c: u8, a: u32| ((c as u32 * a + 255 * (255 - a)) / 255) as u8;
    let mut rgb = Vec::with_capacity((info.width * info.height * 3) as usize);
    match info.color_type {
        png::ColorType::Rgb => rgb.extend_from_slice(data),
        png::ColorType::Rgba => {
            for p in data.chunks_exact(4) {
                let a = p[3] as u32;
                rgb.extend_from_slice(&[blend(p[0], a), blend(p[1], a), blend(p[2], a)]);
            }
        }
        png::ColorType::Grayscale => {
            for g in data {
                rgb.extend_from_slice(&[*g, *g, *g]);
            }
        }
        png::ColorType::GrayscaleAlpha => {
            for p in data.chunks_exact(2) {
                let v = blend(p[0], p[1] as u32);
                rgb.extend_from_slice(&[v, v, v]);
            }
        }
        png::ColorType::Indexed => return Err("Format PNG tidak didukung".into()),
    }
    Ok(Img { w: info.width, h: info.height, rgb })
}

fn push(out: &mut Vec<u8>, offs: &mut Vec<usize>, body: &[u8]) {
    offs.push(out.len());
    let num = offs.len();
    out.extend_from_slice(format!("{num} 0 obj\n").as_bytes());
    out.extend_from_slice(body);
    out.extend_from_slice(b"\nendobj\n");
}

fn stream(dict: &str, data: &[u8]) -> Vec<u8> {
    let mut b = format!("<< {dict} /Length {} >>\nstream\n", data.len()).into_bytes();
    b.extend_from_slice(data);
    b.extend_from_slice(b"\nendstream");
    b
}

/// Objek: 1 katalog, 2 daftar halaman, lalu per halaman (3+3i) halaman, (4+3i) isi, (5+3i) gambar.
pub fn build(pages: &[Img]) -> Result<Vec<u8>, String> {
    let mut out = b"%PDF-1.4\n%\xE2\xE3\xCF\xD3\n".to_vec();
    let mut offs: Vec<usize> = Vec::new();
    push(&mut out, &mut offs, b"<< /Type /Catalog /Pages 2 0 R >>");
    let kids: Vec<String> = (0..pages.len()).map(|i| format!("{} 0 R", 3 + 3 * i)).collect();
    push(&mut out, &mut offs, format!("<< /Type /Pages /Kids [{}] /Count {} >>", kids.join(" "), pages.len()).as_bytes());
    for (i, img) in pages.iter().enumerate() {
        let (page, content, image) = (3 + 3 * i, 4 + 3 * i, 5 + 3 * i);
        push(
            &mut out,
            &mut offs,
            format!("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 {image} 0 R >> >> /Contents {content} 0 R >>").as_bytes(),
        );
        push(&mut out, &mut offs, &stream("", b"q 595 0 0 842 0 0 cm /Im0 Do Q"));
        let mut z = ZlibEncoder::new(Vec::new(), Compression::default());
        z.write_all(&img.rgb).map_err(|e| e.to_string())?;
        let packed = z.finish().map_err(|e| e.to_string())?;
        let dict = format!(
            "/Type /XObject /Subtype /Image /Width {} /Height {} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode",
            img.w, img.h
        );
        push(&mut out, &mut offs, &stream(&dict, &packed));
    }
    let xref = out.len();
    out.extend_from_slice(format!("xref\n0 {}\n0000000000 65535 f \n", offs.len() + 1).as_bytes());
    for o in &offs {
        out.extend_from_slice(format!("{o:010} 00000 n \n").as_bytes());
    }
    out.extend_from_slice(format!("trailer\n<< /Size {} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n", offs.len() + 1).as_bytes());
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn png_rgba(w: u32, h: u32, px: &[u8]) -> Vec<u8> {
        let mut v = Vec::new();
        {
            let mut e = png::Encoder::new(&mut v, w, h);
            e.set_color(png::ColorType::Rgba);
            e.set_depth(png::BitDepth::Eight);
            let mut wr = e.write_header().unwrap();
            wr.write_image_data(px).unwrap();
        }
        v
    }

    #[test]
    fn decode_blends_alpha_over_white() {
        let bytes = png_rgba(2, 1, &[0, 0, 0, 255, 0, 0, 0, 0]);
        let img = decode_png(&bytes).unwrap();
        assert_eq!((img.w, img.h), (2, 1));
        assert_eq!(img.rgb, vec![0, 0, 0, 255, 255, 255]);
    }

    #[test]
    fn pdf_structure_and_offsets() {
        let a = decode_png(&png_rgba(1, 1, &[10, 20, 30, 255])).unwrap();
        let b = decode_png(&png_rgba(1, 1, &[1, 2, 3, 255])).unwrap();
        let pdf = build(&[a, b]).unwrap();
        assert!(pdf.starts_with(b"%PDF-1.4"));
        assert!(pdf.ends_with(b"%%EOF\n"));
        let text = String::from_utf8_lossy(&pdf).to_string();
        let sx = text.rfind("startxref\n").unwrap() + "startxref\n".len();
        let off: usize = text[sx..].lines().next().unwrap().parse().unwrap();
        assert!(pdf[off..].starts_with(b"xref"));
        // 2 + 3*2 objek, tiap offset menunjuk ke "N 0 obj"
        let table = &text[off..];
        let entries: Vec<&str> = table.lines().skip(3).take(8).collect();
        for (i, e) in entries.iter().enumerate() {
            let o: usize = e[..10].parse().unwrap();
            assert!(pdf[o..].starts_with(format!("{} 0 obj", i + 1).as_bytes()), "objek {}", i + 1);
        }
        assert!(text.contains("/Count 2"));
    }
}
