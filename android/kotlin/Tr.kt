package __PKG__

import android.content.Context

/** Terjemahan teks widget. Kunci = teks bahasa Indonesia. Bahasa: id, en, jv, su. */
object Tr {
    fun lang(ctx: Context): String = ctx.getSharedPreferences("ui", Context.MODE_PRIVATE).getString("lang", null) ?: WStyle.sysLang()

    // en, jv, su
    private val D: Map<String, Array<String>> = mapOf(
        "Hutang Piutang" to arrayOf("Debts & Receivables", "Utang Piutang", "Hutang Piutang"),
        "Tunai" to arrayOf("Cash", "Tunai", "Tunai"),
        "Tabungan" to arrayOf("Savings", "Tabungan", "Tabungan"),
        "Dompet" to arrayOf("Wallet", "Dompet", "Dompét"),
        "Pelanggan" to arrayOf("Customers", "Pelanggan", "Palanggan"),
        "Belum ada data pelanggan. Ketuk untuk membuka." to arrayOf("No customer data yet. Tap to open.", "Durung ana data pelanggan. Pencet kanggo mbukak.", "Teu acan aya data palanggan. Ketok pikeun muka."),
        "Hutang" to arrayOf("Debts", "Utang", "Hutang"),
        "Piutang" to arrayOf("Receivables", "Piutang", "Piutang"),
        "Tidak ada catatan" to arrayOf("No records", "Ora ana cathetan", "Teu aya catetan"),
        "Total tunai" to arrayOf("Total cash", "Total dhuwit tunai", "Total tunai"),
        "Tunai + dompet" to arrayOf("Cash + wallet", "Tunai + dompet", "Tunai + dompét"),
        "Terkumpul" to arrayOf("Saved", "Kekumpul", "Kakumpul"),
        "Target" to arrayOf("Target", "Target", "Target"),
        "Sisa dompet" to arrayOf("Wallet left", "Sisa dompet", "Sésa dompét"),
        "Terpakai" to arrayOf("Spent", "Kanggo", "Kapaké"),
        "Belum ada riwayat tunai. Ketuk + untuk mencatat." to arrayOf(
            "No cash history yet. Tap + to add.", "Durung ana riwayat tunai. Pencet + kanggo nyathet.", "Acan aya riwayat tunai. Ketok + pikeun nyatet."),
        "Belum ada tujuan. Ketuk + untuk menambah." to arrayOf(
            "No goals yet. Tap + to add.", "Durung ana tujuan. Pencet + kanggo nambah.", "Acan aya tujuan. Ketok + pikeun nambahan."),
        "Tidak ada perjalanan. Ketuk + untuk memulai." to arrayOf(
            "No trip. Tap + to start.", "Ora ana lelungan. Pencet + kanggo miwiti.", "Teu aya lalampahan. Ketok + pikeun ngamimitian."),
        "Uang masuk" to arrayOf("Money in", "Dhuwit mlebu", "Duit asup"),
        "Uang keluar" to arrayOf("Money out", "Dhuwit metu", "Duit kaluar"),
        "Janji bayar hari ini" to arrayOf("Due today", "Janji mbayar dina iki", "Jangji mayar poé ieu"),
        "Terlambat" to arrayOf("Overdue", "Telat", "Telat"),
        "Janji bayar" to arrayOf("Due", "Janji mbayar", "Jangji mayar"),
        "hari lagi" to arrayOf("days left", "dina maneh", "poé deui"),
        "hari" to arrayOf("days", "dina", "poé"),
        "Tidak diketahui" to arrayOf("Unknown", "Ora ngerti", "Teu apal"),
        "dari" to arrayOf("of", "saka", "tina"),
    )

    fun t(ctx: Context, key: String): String {
        val i = when (lang(ctx)) { "en" -> 0; "jv" -> 1; "su" -> 2; else -> return key }
        return D[key]?.get(i) ?: key
    }
}
