package id.dstech.keuangan

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import kotlin.math.abs

/** Widget Dompet: sisa uang bawaan perjalanan yang sedang aktif dan beberapa catatan terakhir. */
class WalletWidget : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (id in appWidgetIds) {
            appWidgetManager.updateAppWidget(id, build(context))
        }
    }

    companion object {
        /** Dipanggil setiap data berubah supaya widget ikut diperbarui. */
        fun refresh(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, WalletWidget::class.java))
            if (ids.isEmpty()) return
            val views = build(ctx)
            for (id in ids) mgr.updateAppWidget(id, views)
        }

        private fun build(ctx: Context): RemoteViews {
            val rv = RemoteViews(ctx.packageName, R.layout.widget_wallet)
            // Perjalanan aktif dibaca dari cache Dompet: {"name","startAt","entries":[{"amount","note","at"}]}
            val obj = try { JSONObject(WalletStore.load(ctx)) } catch (e: Exception) { null }
            val list = ArrayList<CashEntry>()
            var left = 0L   // sisa uang sendiri (uang titipan tidak dihitung)
            var used = 0L   // pengeluaran sendiri
            if (obj != null) {
                val arr = obj.optJSONArray("entries")
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        val o = arr.optJSONObject(i) ?: continue
                        val amount = o.optLong("amount")
                        list.add(CashEntry(o.optLong("id"), amount, o.optString("note"), o.optLong("at")))
                        if (!o.optBoolean("titip", false) && !o.optBoolean("tf", false)) {
                            left += amount
                            if (amount < 0L && !o.optBoolean("start", false)) used += -amount
                        }
                    }
                }
            }
            val all = list.sortedWith(compareByDescending<CashEntry> { it.at }.thenByDescending { it.id })
            rv.setTextViewText(
                R.id.w_title,
                if (obj != null) Tr.t(ctx, "Dompet") + " • " + obj.optString("name") else ctx.getString(R.string.widget_wallet_name)
            )
            rv.setTextViewText(R.id.w_total, if (obj != null && obj.optBoolean("quick", false)) Tr.t(ctx, "Tidak diketahui") else Fmt.rupiah(left))
            rv.setTextViewText(R.id.w_all, Fmt.rupiah(used))

            val shown = all.take(4)
            rv.setViewVisibility(R.id.w_empty, if (shown.isEmpty()) View.VISIBLE else View.GONE)

            val rows = intArrayOf(R.id.w_r1, R.id.w_r2, R.id.w_r3, R.id.w_r4)
            val names = intArrayOf(R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4)
            val amounts = intArrayOf(R.id.w_a1, R.id.w_a2, R.id.w_a3, R.id.w_a4)

            for (i in rows.indices) {
                if (i < shown.size) {
                    val e = shown[i]
                    rv.setViewVisibility(rows[i], View.VISIBLE)
                    rv.setTextViewText(
                        names[i],
                        e.note.ifBlank { if (e.amount >= 0L) Tr.t(ctx, "Uang masuk") else Tr.t(ctx, "Uang keluar") }
                    )
                    rv.setTextViewText(
                        amounts[i],
                        (if (e.amount >= 0L) "+ " else "- ") + Fmt.rupiah(abs(e.amount))
                    )
                    rv.setTextColor(amounts[i], if (e.amount >= 0L) C.GREEN else C.RED)
                } else {
                    rv.setViewVisibility(rows[i], View.GONE)
                }
            }

            val flags = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT

            // Request code unik per widget (DebtWidget 0-1, SavingsWidget 10-11, MoneyWidget 20-21), karena extras
            // tidak ikut diperhitungkan saat Android membandingkan PendingIntent.
            val openApp = Intent(ctx, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("tab", 3)
            rv.setOnClickPendingIntent(
                R.id.w_root,
                PendingIntent.getActivity(ctx, 30, openApp, flags)
            )

            val addIntent = Intent(ctx, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("tab", 3)
                .putExtra("add", true)
            rv.setOnClickPendingIntent(
                R.id.w_add,
                PendingIntent.getActivity(ctx, 31, addIntent, flags)
            )
            WStyle.wallet(ctx, rv)
            return rv
        }
    }
}
