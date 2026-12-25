package __PKG__

import android.Manifest
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.File

@InvokeArg
class ExportArgs {
    lateinit var path: String
    lateinit var name: String
    lateinit var mime: String
    var share: Boolean = false
}

@InvokeArg
class WidgetArgs {
    lateinit var json: String
}

@InvokeArg
class ThemeArgs {
    var light: Boolean = false
}

/**
 * Jembatan tipis ke Android untuk hal yang tidak bisa dilakukan Rust/WebView sendiri:
 * ekspor berkas, data dan penyegaran widget, intent dari widget, warna status bar, dan tombol kembali.
 */
@TauriPlugin
class NativePlugin(private val activity: Activity) : Plugin(activity) {

    private var web: WebView? = null
    @Volatile private var pendingTab = -1
    @Volatile private var pendingAdd = false

    // ------------------------------------------------------------ Siklus hidup

    override fun load(webView: WebView) {
        web = webView
        readIntent(activity.intent)
        activity.runOnUiThread {
            val comp = activity as? ComponentActivity
            if (comp != null) {
                comp.onBackPressedDispatcher.addCallback(comp, object : OnBackPressedCallback(true) {
                    override fun handleOnBackPressed() {
                        webView.evaluateJavascript("window.handleBack&&window.handleBack()") { r ->
                            if (r != "true") {
                                isEnabled = false
                                comp.onBackPressedDispatcher.onBackPressed()
                                isEnabled = true
                            }
                        }
                    }
                })
            }
        }
    }

    /** Aplikasi sudah berjalan lalu widget diketuk: buka tab langsung. */
    override fun onNewIntent(intent: Intent) {
        readIntent(intent)
        val t = pendingTab
        if (t >= 0) {
            val add = pendingAdd
            pendingTab = -1
            pendingAdd = false
            activity.runOnUiThread { web?.evaluateJavascript("window.openTab&&window.openTab($t,$add)", null) }
        }
    }

    /** Intent dari widget: "tab" memilih tab, "add" membuka formulir tambah di tab itu. */
    private fun readIntent(i: Intent?) {
        if (i == null || !i.hasExtra("tab")) return
        pendingTab = i.getIntExtra("tab", 0)
        pendingAdd = i.getBooleanExtra("add", false)
        i.removeExtra("tab")
        i.removeExtra("add")
    }

    @Command
    fun takePending(invoke: Invoke) {
        val t = pendingTab
        val add = pendingAdd
        pendingTab = -1
        pendingAdd = false
        invoke.resolve(JSObject().put("value", if (t < 0) "" else "$t,$add"))
    }

    // ------------------------------------------------------------ Widget dan tema

    @Command
    fun widgets(invoke: Invoke) {
        try {
            val a = invoke.parseArgs(WidgetArgs::class.java)
            Snap.save(activity, a.json)
            DebtWidget.refresh(activity)
            SavingsWidget.refresh(activity)
            MoneyWidget.refresh(activity)
            WalletWidget.refresh(activity)
            PelangganWidget.refresh(activity)
            invoke.resolve()
        } catch (e: Exception) {
            invoke.reject(e.message ?: "Gagal memperbarui widget")
        }
    }

    /** Warna latar WebView, status bar, dan bilah navigasi mengikuti tema aplikasi. */
    @Command
    @Suppress("DEPRECATION")
    fun theme(invoke: Invoke) {
        val light = invoke.parseArgs(ThemeArgs::class.java).light
        val bg = if (light) Color.parseColor("#F3F5F9") else Color.BLACK
        activity.runOnUiThread {
            web?.setBackgroundColor(bg)
            val w = activity.window
            w.statusBarColor = bg
            w.navigationBarColor = bg
            val c = WindowCompat.getInsetsController(w, w.decorView)
            c.isAppearanceLightStatusBars = light
            c.isAppearanceLightNavigationBars = light
        }
        invoke.resolve()
    }

    /**
     * Tinggi status bar dan bilah gestur (px CSS) yang benar-benar menutupi WebView, supaya header dan
     * navigasi tidak mepet. Bila WebView sudah berada di bawah status bar, hasilnya 0.
     */
    @Command
    fun insets(invoke: Invoke) {
        activity.runOnUiThread {
            try {
                val w = web
                val decor = activity.window.decorView
                val bars = ViewCompat.getRootWindowInsets(decor)
                    ?.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
                var top = 0
                var bottom = 0
                if (w != null && bars != null) {
                    val loc = IntArray(2)
                    w.getLocationInWindow(loc)
                    val below = (decor.height - (loc[1] + w.height)).coerceAtLeast(0)
                    top = (bars.top - loc[1]).coerceAtLeast(0)
                    bottom = (bars.bottom - below).coerceAtLeast(0)
                }
                val d = activity.resources.displayMetrics.density.toDouble()
                val o = JSObject()
                o.put("top", top / d)
                o.put("bottom", bottom / d)
                invoke.resolve(o)
            } catch (e: Exception) {
                invoke.reject(e.message ?: "Gagal membaca inset")
            }
        }
    }

    // ------------------------------------------------------------ Ekspor

    @Command
    fun export(invoke: Invoke) {
        try {
            val a = invoke.parseArgs(ExportArgs::class.java)
            val file = File(a.path)
            var saved = false

            // Android 10 ke atas: simpan ke Download/Keuangan tanpa izin tambahan.
            if (!a.share && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, a.name)
                    put(MediaStore.Downloads.MIME_TYPE, a.mime)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Keuangan")
                }
                val uri = activity.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                if (uri != null) {
                    activity.contentResolver.openOutputStream(uri)?.use { it.write(file.readBytes()); saved = true }
                }
            }

            // Android 8-9: butuh izin penyimpanan untuk menulis ke folder Download.
            if (!a.share && Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                val perm = Manifest.permission.WRITE_EXTERNAL_STORAGE
                if (ContextCompat.checkSelfPermission(activity, perm) != PackageManager.PERMISSION_GRANTED) {
                    activity.runOnUiThread { ActivityCompat.requestPermissions(activity, arrayOf(perm), 1001) }
                    invoke.reject("Izinkan akses penyimpanan dulu, lalu ketuk simpan lagi")
                    return
                }
                @Suppress("DEPRECATION")
                val out = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Keuangan").apply { mkdirs() }
                file.copyTo(File(out, a.name), overwrite = true)
                saved = true
            }

            if (saved) {
                invoke.resolve(JSObject().put("message", "Tersimpan di Download/Keuangan"))
                return
            }

            val uri = FileProvider.getUriForFile(activity, activity.packageName + ".files", file)
            val send = Intent(Intent.ACTION_SEND).apply {
                type = a.mime
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            activity.runOnUiThread {
                activity.startActivity(Intent.createChooser(send, "Bagikan atau simpan"))
            }
            invoke.resolve(JSObject().put("message", "Siap dibagikan"))
        } catch (e: Exception) {
            invoke.reject(e.message ?: "Gagal mengekspor")
        }
    }
}
