package id.dstech.keuangan

import android.content.Context
import org.json.JSONObject

/**
 * Cache lokal untuk satu perjalanan Dompet yang sedang aktif.
 * Isinya satu string JSON: {"name","startAt","entries":[{"id","amount","note","at"}]}.
 * String kosong = tidak ada perjalanan aktif. Sumber kebenaran ada di Firestore (lihat CloudRepo).
 */
object WalletStore {
    private const val PREFS = "wallet"
    private const val KEY = "json"
    private const val KEY_TRIPS = "trips"

    fun load(ctx: Context): String =
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "") ?: ""

    private fun saveLocal(ctx: Context, json: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
        WalletWidget.refresh(ctx)
        MoneyWidget.refresh(ctx)
    }

    fun loadTrips(ctx: Context): String =
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_TRIPS, "") ?: ""

    fun replaceTrips(ctx: Context, json: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_TRIPS, json).apply()
    }

    fun saveTrips(ctx: Context, json: String) {
        replaceTrips(ctx, json)
        CloudRepo.pushTrips(json)
    }

    /** Ganti cache dengan data dari cloud (tanpa mendorong balik). */
    fun replaceAll(ctx: Context, json: String) = saveLocal(ctx, json)

    /** Kosongkan cache lokal, dipakai saat keluar akun. */
    fun clear(ctx: Context) {
        saveLocal(ctx, "")
        replaceTrips(ctx, "")
    }

    fun save(ctx: Context, json: String) {
        saveLocal(ctx, json)
        CloudRepo.pushWallet(json)
    }

    /** Perjalanan selesai: hapus lokal dan di cloud. */
    fun remove(ctx: Context) {
        saveLocal(ctx, "")
        CloudRepo.removeWallet()
    }

    private fun parse(ctx: Context): JSONObject? =
        try { JSONObject(load(ctx)) } catch (e: Exception) { null }

    /** Uang bawaan yang diambil dari Tunai dan masih di perjalanan: tidak dihitung sebagai Tunai. */
    fun locked(ctx: Context): Long {
        val o = parse(ctx) ?: return 0L
        if (!o.optBoolean("fromCash", false)) return 0L
        val arr = o.optJSONArray("entries") ?: return 0L
        for (i in 0 until arr.length()) {
            val e = arr.optJSONObject(i) ?: continue
            if (e.optBoolean("start", false)) return e.optLong("amount")
        }
        return 0L
    }

    /** Sisa uang di Dompet = jumlah seluruh catatan perjalanan aktif. */
    fun balance(ctx: Context): Long {
        val o = parse(ctx) ?: return 0L
        if (o.optBoolean("quick", false)) return 0L // mode buru-buru: sisa tidak diketahui
        val arr = o.optJSONArray("entries") ?: return 0L
        var t = 0L
        for (i in 0 until arr.length()) {
            val e = arr.optJSONObject(i) ?: continue
            if (!e.optBoolean("titip", false) && !e.optBoolean("tf", false)) t += e.optLong("amount") // titipan dan uang transfer bukan uang tunai di dompet
        }
        return t
    }
}
