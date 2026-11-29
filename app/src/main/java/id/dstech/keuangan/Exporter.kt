package id.dstech.keuangan

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.pdf.PdfDocument
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import androidx.core.content.FileProvider
import org.json.JSONArray
import java.io.ByteArrayOutputStream
import java.io.File

/**
 * Menyimpan hasil ekspor riwayat Dompet.
 * Halaman digambar oleh HTML (canvas) lalu dikirim ke sini sebagai array PNG base64.
 * PNG: halaman pertama disimpan apa adanya. PDF: tiap PNG menjadi satu halaman A4.
 */
object Exporter {
    private const val PDF = "application/pdf"

    /** Mengembalikan "ok:..." atau "err:...". Dipanggil dari thread JavascriptInterface. */
    fun export(activity: Activity, pagesJson: String, rawName: String, mime: String): String {
        return try {
            val pages = JSONArray(pagesJson)
            if (pages.length() == 0) return "err:Tidak ada halaman untuk diekspor"
            val name = rawName.replace(Regex("[^A-Za-z0-9._-]"), "_")

            val bytes = if (mime == PDF) buildPdf(pages) else Base64.decode(pages.getString(0), Base64.DEFAULT)

            // Salinan di cache untuk dibagikan lewat menu bagikan bawaan HP.
            val dir = File(activity.cacheDir, "exports").apply { mkdirs() }
            val file = File(dir, name)
            file.writeBytes(bytes)

            // Android 10 ke atas: simpan juga ke Download/Keuangan tanpa izin tambahan.
            var saved = false
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, name)
                    put(MediaStore.Downloads.MIME_TYPE, mime)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Keuangan")
                }
                val uri = activity.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                if (uri != null) {
                    activity.contentResolver.openOutputStream(uri)?.use { it.write(bytes); saved = true }
                }
            }

            val uri = FileProvider.getUriForFile(activity, activity.packageName + ".files", file)
            val send = Intent(Intent.ACTION_SEND).apply {
                type = mime
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            activity.runOnUiThread {
                activity.startActivity(Intent.createChooser(send, "Bagikan atau simpan"))
            }
            if (saved) "ok:Tersimpan di Download/Keuangan" else "ok:Siap dibagikan"
        } catch (e: Exception) {
            "err:" + (e.message ?: "Gagal mengekspor")
        }
    }

    private fun buildPdf(pages: JSONArray): ByteArray {
        val doc = PdfDocument()
        val paint = Paint(Paint.FILTER_BITMAP_FLAG)
        for (i in 0 until pages.length()) {
            val raw = Base64.decode(pages.getString(i), Base64.DEFAULT)
            val bmp: Bitmap = BitmapFactory.decodeByteArray(raw, 0, raw.size) ?: continue
            val info = PdfDocument.PageInfo.Builder(595, 842, i + 1).create() // A4 dalam poin
            val page = doc.startPage(info)
            page.canvas.drawBitmap(bmp, null, RectF(0f, 0f, 595f, 842f), paint)
            doc.finishPage(page)
            bmp.recycle()
        }
        val out = ByteArrayOutputStream()
        doc.writeTo(out)
        doc.close()
        return out.toByteArray()
    }
}
