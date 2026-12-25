package __PKG__

import android.content.Context
import android.widget.RemoteViews

/** Tema dan bahasa widget (RemoteViews tidak bisa memakai CSS, jadi warna dan teks diatur lewat kode). */
object WStyle {
    fun prefs(ctx: Context) = ctx.getSharedPreferences("ui", Context.MODE_PRIVATE)
    /** Bawaan mengikuti sistem sampai pengguna memilih sendiri di Pengaturan. */
    fun sysTheme(ctx: Context): String =
        if ((ctx.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) ==
            android.content.res.Configuration.UI_MODE_NIGHT_NO) "light" else "dark"

    fun sysLang(): String = when (java.util.Locale.getDefault().language) {
        "in", "id" -> "id"; "en" -> "en"; "jv" -> "jv"; "su" -> "su"; else -> "en"
    }

    /** Pilihan pengguna: "system" (bawaan), "dark", atau "light". */
    fun choice(ctx: Context, key: String): String =
        prefs(ctx).getString(key, "system").let { if (it == "dark" || it == "light") it!! else "system" }
    private fun resolve(ctx: Context, key: String): String =
        choice(ctx, key).let { if (it == "system") sysTheme(ctx) else it }
    fun theme(ctx: Context): String = resolve(ctx, "theme")
    fun wtheme(ctx: Context): String = resolve(ctx, "wtheme")
    fun light(ctx: Context) = wtheme(ctx) == "light"

    private fun apply(
        ctx: Context, rv: RemoteViews, root: Int,
        white: IntArray, muted: IntArray, stroke: IntArray, texts: Map<Int, String>
    ) {
        for ((id, key) in texts) rv.setTextViewText(id, Tr.t(ctx, key))
        if (!light(ctx)) return
        rv.setInt(root, "setBackgroundResource", R.drawable.widget_bg_light)
        for (i in white) rv.setTextColor(i, 0xFF0B1220.toInt())
        for (i in muted) rv.setTextColor(i, 0xFF5B6678.toInt())
        for (i in stroke) rv.setInt(i, "setBackgroundColor", 0xFFD5DCEA.toInt())
    }

    fun debt(ctx: Context, rv: RemoteViews) = apply(ctx, rv, R.id.w_root,
        intArrayOf(R.id.zd_1, R.id.w_h_n1, R.id.w_h_n2, R.id.w_h_n3, R.id.w_p_n1, R.id.w_p_n2, R.id.w_p_n3),
        intArrayOf(R.id.zd_2, R.id.zd_3, R.id.zd_5, R.id.w_h_empty, R.id.w_h_d1, R.id.w_h_d2, R.id.w_h_d3, R.id.zd_7, R.id.w_p_empty, R.id.w_p_d1, R.id.w_p_d2, R.id.w_p_d3),
        intArrayOf(R.id.zd_4, R.id.zd_6),
        mapOf(R.id.zd_1 to "Hutang Piutang", R.id.zd_2 to "Hutang", R.id.zd_3 to "Piutang", R.id.zd_5 to "Hutang", R.id.w_h_empty to "Tidak ada catatan", R.id.zd_7 to "Piutang", R.id.w_p_empty to "Tidak ada catatan"))

    fun pelanggan(ctx: Context, rv: RemoteViews) = apply(ctx, rv, R.id.p_root,
        intArrayOf(R.id.zp_1, R.id.p_n1, R.id.p_n2, R.id.p_n3, R.id.p_n4),
        intArrayOf(R.id.p_empty),
        intArrayOf(),
        mapOf(R.id.zp_1 to "Pelanggan", R.id.p_empty to "Belum ada data pelanggan. Ketuk untuk membuka."))

    fun money(ctx: Context, rv: RemoteViews) = apply(ctx, rv, R.id.m_root,
        intArrayOf(R.id.zm_1, R.id.m_total, R.id.m_all, R.id.m_n1, R.id.m_n2, R.id.m_n3, R.id.m_n4),
        intArrayOf(R.id.zm_2, R.id.zm_3, R.id.m_empty),
        intArrayOf(R.id.zm_4),
        mapOf(R.id.zm_1 to "Tunai", R.id.zm_2 to "Total tunai", R.id.zm_3 to "Tunai + dompet", R.id.m_empty to "Belum ada riwayat tunai. Ketuk + untuk mencatat."))

    fun savings(ctx: Context, rv: RemoteViews) = apply(ctx, rv, R.id.s_root,
        intArrayOf(R.id.zs_1, R.id.s_saved, R.id.s_target, R.id.s_n1, R.id.s_n2, R.id.s_n3),
        intArrayOf(R.id.zs_2, R.id.zs_3, R.id.s_empty, R.id.s_t1, R.id.s_t2, R.id.s_t3),
        intArrayOf(R.id.zs_4),
        mapOf(R.id.zs_1 to "Tabungan", R.id.zs_2 to "Terkumpul", R.id.zs_3 to "Target", R.id.s_empty to "Belum ada tujuan. Ketuk + untuk menambah."))

    fun wallet(ctx: Context, rv: RemoteViews) = apply(ctx, rv, R.id.w_root,
        intArrayOf(R.id.w_title, R.id.w_total, R.id.w_all, R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4),
        intArrayOf(R.id.zw_1, R.id.zw_2, R.id.w_empty),
        intArrayOf(R.id.zw_3),
        mapOf(R.id.zw_1 to "Sisa dompet", R.id.zw_2 to "Terpakai", R.id.w_empty to "Tidak ada perjalanan. Ketuk + untuk memulai."))
}
