package id.dstech.keuangan

import android.content.Context
import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object Fmt {
    private val ID = Locale("id", "ID")

    fun rupiah(n: Long): String {
        val df = DecimalFormat("#,##0", DecimalFormatSymbols(ID))
        return "Rp " + df.format(n)
    }

    private val JV = arrayOf("Jan", "Féb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nop", "Des")
    private val SU = arrayOf("Jan", "Péb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nop", "Des")

    fun date(ts: Long): String = SimpleDateFormat("d MMM yyyy", ID).format(Date(ts))

    /** Tanggal sesuai bahasa pilihan di Pengaturan. */
    fun date(ctx: Context, ts: Long): String = when (Tr.lang(ctx)) {
        "en" -> SimpleDateFormat("d MMM yyyy", Locale.US).format(Date(ts))
        "jv", "su" -> {
            val c = java.util.Calendar.getInstance().apply { timeInMillis = ts }
            val m = (if (Tr.lang(ctx) == "jv") JV else SU)[c.get(java.util.Calendar.MONTH)]
            "${c.get(java.util.Calendar.DAY_OF_MONTH)} $m ${c.get(java.util.Calendar.YEAR)}"
        }
        else -> date(ts)
    }
}
