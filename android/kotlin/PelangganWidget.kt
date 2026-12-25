package __PKG__

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews

/** Widget Pelanggan: sampai 4 data yang paling sering disalin. */
class PelangganWidget : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) appWidgetManager.updateAppWidget(id, build(context))
    }

    companion object {
        fun refresh(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, PelangganWidget::class.java))
            if (ids.isEmpty()) return
            val views = build(ctx)
            for (id in ids) mgr.updateAppWidget(id, views)
        }

        private fun build(ctx: Context): RemoteViews {
            val rv = RemoteViews(ctx.packageName, R.layout.widget_pelanggan)
            val root = Snap.root(ctx)
            // Triple(nama, nomor, jumlah disalin): yang paling sering disalin di atas, seri diurut abjad.
            val items = ArrayList<Triple<String, String, Int>>()
            root.optJSONArray("pelanggan")?.let { a ->
                for (i in 0 until a.length()) a.optJSONObject(i)?.let {
                    items.add(Triple(it.optString("name"), it.optString("value"), it.optInt("copies", 0)))
                }
            }
            items.sortWith(compareByDescending<Triple<String, String, Int>> { it.third }.thenBy { it.first.lowercase() })

            val rows = intArrayOf(R.id.p_r1, R.id.p_r2, R.id.p_r3, R.id.p_r4)
            val names = intArrayOf(R.id.p_n1, R.id.p_n2, R.id.p_n3, R.id.p_n4)
            val counts = intArrayOf(R.id.p_c1, R.id.p_c2, R.id.p_c3, R.id.p_c4)
            WStyle.pelanggan(ctx, rv)
            rv.setViewVisibility(R.id.p_empty, if (items.isEmpty()) View.VISIBLE else View.GONE)
            for (i in rows.indices) {
                if (i < items.size) {
                    rv.setViewVisibility(rows[i], View.VISIBLE)
                    rv.setTextViewText(names[i], items[i].first)
                    rv.setTextViewText(counts[i], items[i].second)
                } else {
                    rv.setViewVisibility(rows[i], View.GONE)
                }
            }

            val flags = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
            // Request code unik: widget lain memakai 0-31.
            val open = Intent(ctx, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("tab", 5)
            rv.setOnClickPendingIntent(R.id.p_root, PendingIntent.getActivity(ctx, 40, open, flags))
            val add = Intent(ctx, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("tab", 5)
                .putExtra("add", true)
            rv.setOnClickPendingIntent(R.id.p_add, PendingIntent.getActivity(ctx, 41, add, flags))
            return rv
        }
    }
}
