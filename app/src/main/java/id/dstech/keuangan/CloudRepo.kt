package id.dstech.keuangan

import android.content.Context
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.CollectionReference
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.Source

/**
 * Sinkronisasi ke Firestore:
 *   users/{uid}/debts/{id}   hutang dan piutang
 *   users/{uid}/goals/{id}   tujuan tabungan (riwayat setoran disimpan di dalam dokumen)
 *   users/{uid}/cash/{id}    riwayat uang tunai (masuk dan keluar) di luar tabungan
 *   users/{uid}/wallet/current   perjalanan Dompet yang sedang aktif (satu dokumen, field "json")
 *   users/{uid}/wallet/history   riwayat perjalanan yang sudah selesai (satu dokumen, array JSON di field "json")
 * Firestore menyimpan antrean tulis saat offline dan mengirimnya otomatis begitu online.
 */
object CloudRepo {

    private fun uid(): String? = FirebaseAuth.getInstance().currentUser?.uid

    private fun col(name: String): CollectionReference? {
        val u = uid() ?: return null
        return FirebaseFirestore.getInstance()
            .collection("users").document(u).collection(name)
    }

    /**
     * Sinkron manual: ambil seluruh data langsung dari server Firestore (bukan dari cache),
     * lalu ganti cache lokal dengan hasilnya. onDone(false) bila gagal (mis. tidak ada koneksi).
     */
    fun syncNow(ctx: Context, onDone: (Boolean) -> Unit) {
        val d = col("debts")
        val g = col("goals")
        val c = col("cash")
        val w = col("wallet")?.document("current")
        val th = col("wallet")?.document("history")
        if (d == null || g == null || c == null || w == null || th == null) {
            onDone(false)
            return
        }
        val app = ctx.applicationContext
        d.get(Source.SERVER).addOnSuccessListener { ds ->
            g.get(Source.SERVER).addOnSuccessListener { gs ->
                c.get(Source.SERVER).addOnSuccessListener { cs ->
                    w.get(Source.SERVER).addOnSuccessListener { ws ->
                        th.get(Source.SERVER).addOnSuccessListener { ts ->
                            DebtStore.replaceAll(app, ds.documents.mapNotNull { parse(it) })
                            GoalStore.replaceAll(app, gs.documents.mapNotNull { parseGoal(it) })
                            CashStore.replaceAll(app, cs.documents.mapNotNull { parseCash(it) })
                            WalletStore.replaceAll(app, ws.getString("json") ?: "")
                            WalletStore.replaceTrips(app, ts.getString("json") ?: "")
                            onDone(true)
                        }.addOnFailureListener { onDone(false) }
                    }.addOnFailureListener { onDone(false) }
                }.addOnFailureListener { onDone(false) }
            }.addOnFailureListener { onDone(false) }
        }.addOnFailureListener { onDone(false) }
    }

    // ------------------------------------------------------------ Hutang

    fun push(d: Debt) {
        col("debts")?.document(d.id.toString())?.set(
            hashMapOf<String, Any>(
                "name" to d.name,
                "amount" to d.amount,
                "note" to d.note,
                "createdAt" to d.createdAt,
                "paid" to d.paid,
                "iOwe" to d.iOwe,
                "dueAt" to d.dueAt,
                "paidAmt" to d.paidAmt,
                "pays" to d.pays
            )
        )
    }

    fun remove(id: Long) {
        col("debts")?.document(id.toString())?.delete()
    }

    private fun parse(doc: DocumentSnapshot): Debt? {
        val id = doc.id.toLongOrNull() ?: return null
        return Debt(
            id = id,
            name = doc.getString("name") ?: "",
            amount = doc.getLong("amount") ?: 0L,
            note = doc.getString("note") ?: "",
            createdAt = doc.getLong("createdAt") ?: id,
            paid = doc.getBoolean("paid") ?: false,
            iOwe = doc.getBoolean("iOwe") ?: true,
            dueAt = doc.getLong("dueAt") ?: 0L,
            paidAmt = doc.getLong("paidAmt") ?: 0L,
            pays = doc.getString("pays") ?: "[]"
        )
    }

    /**
     * Pantau perubahan hutang di cloud; setiap ada perubahan, cache lokal diganti lalu onChange()
     * dipanggil (di main thread). Data lama dari versi lokal-saja diunggah sekali saat cloud masih kosong.
     */
    fun listen(ctx: Context, onChange: () -> Unit): ListenerRegistration? {
        val c = col("debts") ?: return null
        val u = uid() ?: return null
        val app = ctx.applicationContext
        val prefs = app.getSharedPreferences("cloud", Context.MODE_PRIVATE)
        val flag = "migrated_$u"

        return c.addSnapshotListener { snap, err ->
            if (err != null || snap == null) return@addSnapshotListener
            val list = snap.documents.mapNotNull { parse(it) }
            val fromCache = snap.metadata.isFromCache
            val migrated = prefs.getBoolean(flag, false)

            // Cache kosong sebelum data server tiba: jangan timpa data lokal.
            if (fromCache && list.isEmpty() && !migrated) return@addSnapshotListener

            if (!fromCache && !migrated) {
                prefs.edit().putBoolean(flag, true).apply()
                val local = DebtStore.load(app)
                if (list.isEmpty() && local.isNotEmpty()) {
                    local.forEach { push(it) } // snapshot berikutnya akan memuat hasilnya
                    return@addSnapshotListener
                }
            }

            DebtStore.replaceAll(app, list)
            onChange()
        }
    }

    // ---------------------------------------------------------- Tabungan

    fun pushGoal(g: Goal) {
        val hist = g.history.map {
            hashMapOf<String, Any>(
                "amount" to it.amount,
                "note" to it.note,
                "at" to it.at
            )
        }
        col("goals")?.document(g.id.toString())?.set(
            hashMapOf<String, Any>(
                "name" to g.name,
                "target" to g.target,
                "createdAt" to g.createdAt,
                "daily" to g.daily,
                "icon" to g.icon,
                "history" to hist
            )
        )
    }

    fun removeGoal(id: Long) {
        col("goals")?.document(id.toString())?.delete()
    }

    private fun parseGoal(doc: DocumentSnapshot): Goal? {
        val id = doc.id.toLongOrNull() ?: return null
        val raw = doc.get("history") as? List<*> ?: emptyList<Any>()
        val hist = ArrayList<Deposit>()
        for (item in raw) {
            val m = item as? Map<*, *> ?: continue
            hist.add(
                Deposit(
                    amount = (m["amount"] as? Number)?.toLong() ?: 0L,
                    note = (m["note"] as? String) ?: "",
                    at = (m["at"] as? Number)?.toLong() ?: 0L
                )
            )
        }
        return Goal(
            id = id,
            name = doc.getString("name") ?: "",
            target = doc.getLong("target") ?: 0L,
            createdAt = doc.getLong("createdAt") ?: id,
            history = hist,
            daily = doc.getLong("daily") ?: 0L,
            icon = doc.getString("icon") ?: ""
        )
    }

    /** Sama seperti listen(), tetapi untuk tujuan tabungan. */
    fun listenGoals(ctx: Context, onChange: () -> Unit): ListenerRegistration? {
        val c = col("goals") ?: return null
        val u = uid() ?: return null
        val app = ctx.applicationContext
        val prefs = app.getSharedPreferences("cloud", Context.MODE_PRIVATE)
        val flag = "migrated_goals_$u"

        return c.addSnapshotListener { snap, err ->
            if (err != null || snap == null) return@addSnapshotListener
            val list = snap.documents.mapNotNull { parseGoal(it) }
            val fromCache = snap.metadata.isFromCache
            val migrated = prefs.getBoolean(flag, false)

            if (fromCache && list.isEmpty() && !migrated) return@addSnapshotListener

            if (!fromCache && !migrated) {
                prefs.edit().putBoolean(flag, true).apply()
                val local = GoalStore.load(app)
                if (list.isEmpty() && local.isNotEmpty()) {
                    local.forEach { pushGoal(it) }
                    return@addSnapshotListener
                }
            }

            GoalStore.replaceAll(app, list)
            onChange()
        }
    }

    // -------------------------------------------------------------- Uang

    fun pushCash(e: CashEntry) {
        col("cash")?.document(e.id.toString())?.set(
            hashMapOf<String, Any>(
                "amount" to e.amount,
                "note" to e.note,
                "at" to e.at
            )
        )
    }

    fun removeCash(id: Long) {
        col("cash")?.document(id.toString())?.delete()
    }

    private fun parseCash(doc: DocumentSnapshot): CashEntry? {
        val id = doc.id.toLongOrNull() ?: return null
        return CashEntry(
            id = id,
            amount = doc.getLong("amount") ?: 0L,
            note = doc.getString("note") ?: "",
            at = doc.getLong("at") ?: id
        )
    }

    /** Sama seperti listen(), tetapi untuk riwayat uang tunai. */
    fun listenCash(ctx: Context, onChange: () -> Unit): ListenerRegistration? {
        val c = col("cash") ?: return null
        val u = uid() ?: return null
        val app = ctx.applicationContext
        val prefs = app.getSharedPreferences("cloud", Context.MODE_PRIVATE)
        val flag = "migrated_cash_$u"

        return c.addSnapshotListener { snap, err ->
            if (err != null || snap == null) return@addSnapshotListener
            val list = snap.documents.mapNotNull { parseCash(it) }
            val fromCache = snap.metadata.isFromCache
            val migrated = prefs.getBoolean(flag, false)

            if (fromCache && list.isEmpty() && !migrated) return@addSnapshotListener

            if (!fromCache && !migrated) {
                prefs.edit().putBoolean(flag, true).apply()
                val local = CashStore.load(app)
                if (list.isEmpty() && local.isNotEmpty()) {
                    local.forEach { pushCash(it) }
                    return@addSnapshotListener
                }
            }

            CashStore.replaceAll(app, list)
            onChange()
        }
    }

    // ------------------------------------------------------------ Dompet

    fun pushWallet(json: String) {
        col("wallet")?.document("current")?.set(hashMapOf<String, Any>("json" to json))
    }

    fun removeWallet() {
        col("wallet")?.document("current")?.delete()
    }

    /** Riwayat perjalanan yang sudah selesai: satu dokumen berisi array JSON. */
    fun pushTrips(json: String) {
        col("wallet")?.document("history")?.set(hashMapOf<String, Any>("json" to json))
    }

    /** Sama seperti listen(), tetapi untuk perjalanan Dompet yang aktif. */
    fun listenWallet(ctx: Context, onChange: () -> Unit): ListenerRegistration? =
        listenJsonDoc(ctx, "current", { WalletStore.load(it) }, { c, j -> WalletStore.replaceAll(c, j) }, { pushWallet(it) }, onChange)

    /** Dan untuk riwayat perjalanan. */
    fun listenTrips(ctx: Context, onChange: () -> Unit): ListenerRegistration? =
        listenJsonDoc(ctx, "history", { WalletStore.loadTrips(it) }, { c, j -> WalletStore.replaceTrips(c, j) }, { pushTrips(it) }, onChange)

    private fun listenJsonDoc(
        ctx: Context,
        docName: String,
        load: (Context) -> String,
        replace: (Context, String) -> Unit,
        push: (String) -> Unit,
        onChange: () -> Unit
    ): ListenerRegistration? {
        val d = col("wallet")?.document(docName) ?: return null
        val u = uid() ?: return null
        val app = ctx.applicationContext
        val prefs = app.getSharedPreferences("cloud", Context.MODE_PRIVATE)
        val flag = "migrated_wallet_${docName}_$u"

        return d.addSnapshotListener { snap, err ->
            if (err != null || snap == null) return@addSnapshotListener
            val json = if (snap.exists()) (snap.getString("json") ?: "") else ""
            val fromCache = snap.metadata.isFromCache
            val migrated = prefs.getBoolean(flag, false)

            if (fromCache && json.isEmpty() && !migrated) return@addSnapshotListener

            if (!fromCache && !migrated) {
                prefs.edit().putBoolean(flag, true).apply()
                val local = load(app)
                if (json.isEmpty() && local.isNotEmpty()) {
                    push(local)
                    return@addSnapshotListener
                }
            }

            replace(app, json)
            onChange()
        }
    }
}
