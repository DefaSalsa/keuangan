package __PKG__

import android.content.Context
import org.json.JSONObject

/**
 * Salinan data untuk widget. Rust mengirim state + pengaturan (lewat NativePlugin.widgets) setiap data berubah;
 * widget tidak bisa memanggil Rust, jadi dibaca dari SharedPreferences ini.
 */
object Snap {
    private const val PREFS = "widgetdata"

    fun save(ctx: Context, json: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("json", json).apply()
        val ui = try { JSONObject(json).optJSONObject("ui") } catch (e: Exception) { null }
        val e = ctx.getSharedPreferences("ui", Context.MODE_PRIVATE).edit()
        for (k in arrayOf("theme", "wtheme")) e.putString(k, ui?.optString(k, "system") ?: "system")
        val lang = ui?.optString("lang", "") ?: ""
        if (lang in arrayOf("id", "en", "jv", "su")) e.putString("lang", lang) else e.remove("lang")
        e.apply()
    }

    fun root(ctx: Context): JSONObject = try {
        JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("json", "{}") ?: "{}")
    } catch (e: Exception) { JSONObject() }
}

object DebtStore {
    fun load(ctx: Context): List<Debt> {
        val arr = Snap.root(ctx).optJSONArray("debts") ?: return emptyList()
        val out = ArrayList<Debt>()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            out.add(Debt(
                id = o.optLong("id"), name = o.optString("name"), amount = o.optLong("amount"),
                note = o.optString("note"), createdAt = o.optLong("createdAt"), paid = o.optBoolean("paid"),
                iOwe = o.optBoolean("iOwe", true), dueAt = o.optLong("dueAt"), paidAmt = o.optLong("paidAmt"),
                pays = o.optJSONArray("pays")?.toString() ?: "[]"
            ))
        }
        return out
    }
}

object GoalStore {
    fun load(ctx: Context): List<Goal> {
        val arr = Snap.root(ctx).optJSONArray("goals") ?: return emptyList()
        val out = ArrayList<Goal>()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            val h = ArrayList<Deposit>()
            val ha = o.optJSONArray("history")
            if (ha != null) for (j in 0 until ha.length()) {
                val d = ha.optJSONObject(j) ?: continue
                h.add(Deposit(d.optLong("amount"), d.optString("note"), d.optLong("at")))
            }
            out.add(Goal(o.optLong("id"), o.optString("name"), o.optLong("target"), o.optLong("createdAt"), h, o.optLong("daily"), o.optString("icon")))
        }
        return out
    }

    /** Pair(total terkumpul, total target) seluruh tujuan. */
    fun totals(list: List<Goal>): Pair<Long, Long> = Pair(list.sumOf { it.saved }, list.sumOf { it.target })
}

object CashStore {
    /** Terbaru di atas (Rust sudah mengurutkan). */
    fun load(ctx: Context): List<CashEntry> {
        val arr = Snap.root(ctx).optJSONArray("cash") ?: return emptyList()
        val out = ArrayList<CashEntry>()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            out.add(CashEntry(o.optLong("id"), o.optLong("amount"), o.optString("note"), o.optLong("at")))
        }
        return out
    }

    fun total(list: List<CashEntry>): Long = list.sumOf { it.amount }
}

object SedekahStore {
    /** Total semua sedekah. Sudah keluar dari Tunai, tapi tidak tercatat di riwayat Tunai. Daftar yang disembunyikan tetap dihitung. */
    fun total(ctx: Context): Long {
        val arr = Snap.root(ctx).optJSONArray("sedekah") ?: return 0L
        var t = 0L
        for (i in 0 until arr.length()) t += arr.optJSONObject(i)?.optLong("amount") ?: 0L
        return t
    }
}

object WalletStore {
    fun load(ctx: Context): String = Snap.root(ctx).optJSONObject("wallet")?.toString() ?: ""

    private fun parse(ctx: Context): JSONObject? = try { JSONObject(load(ctx)) } catch (e: Exception) { null }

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
        val arr = o.optJSONArray("entries") ?: return 0L
        var t = 0L
        for (i in 0 until arr.length()) {
            val e = arr.optJSONObject(i) ?: continue
            if (!e.optBoolean("titip", false) && !e.optBoolean("tf", false)) t += e.optLong("amount") // titipan dan uang transfer bukan uang tunai di dompet
        }
        return t
    }
}
