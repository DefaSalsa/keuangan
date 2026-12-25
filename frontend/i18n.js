/* Terjemahan antarmuka. Sumber = teks bahasa Indonesia di kode; tiap entri: [id, en, jv, su].
   Teks diganti pada node teks, placeholder, title, dan aria-label. Terjemahan jv/su dibuat dengan bantuan AI,
   sebaiknya dicek penutur asli. */
(function () {
  var L = [
    // bulan & hari
    ['Januari','January','Januari','Januari'],['Februari','February','Februari','Pébruari'],['Maret','March','Maret','Maret'],['April','April','April','April'],['Mei','May','Mei','Méi'],['Juni','June','Juni','Juni'],['Juli','July','Juli','Juli'],['Agustus','August','Agustus','Agustus'],['September','September','September','Séptémber'],['Oktober','October','Oktober','Oktober'],['November','November','November','Nopémber'],['Desember','December','Desember','Désémber'],
    ['Agu','Aug','Agu','Ags'],['Okt','Oct','Okt','Okt'],['Des','Dec','Des','Dés'],['Feb','Feb','Féb','Péb'],['Nov','Nov','Nop','Nop'],
    ['Ahad','Sunday','Minggu','Minggu'],['Senin','Monday','Senin','Senén'],['Selasa','Tuesday','Selasa','Salasa'],['Rabu','Wednesday','Rebo','Rebo'],['Kamis','Thursday','Kemis','Kemis'],['Jumat','Friday','Jumuwah','Jumaah'],['Sabtu','Saturday','Setu','Saptu'],
    ['Ahd','Sun','Mgg','Mgg'],['Sen','Mon','Sen','Sen'],['Sel','Tue','Sel','Sal'],['Rab','Wed','Reb','Reb'],['Kam','Thu','Kem','Kem'],['Jum','Fri','Jum','Jum'],['Sab','Sat','Set','Sap'],
    // navigasi & umum
    ['Hutang Piutang','Debts','Utang Piutang','Hutang Piutang'],['Tabungan','Savings','Tabungan','Tabungan'],['Tunai','Cash','Tunai','Tunai'],['Dompet','Wallet','Dompet','Dompét'],
    ['Hutang','Debts','Utang','Hutang'],['Piutang','Receivables','Piutang','Piutang'],['HUTANG','DEBTS','UTANG','HUTANG'],['PIUTANG','RECEIVABLES','PIUTANG','PIUTANG'],
    ['Keluar akun?','Sign out?','Metu saka akun?','Kaluar akun?'],['Keluar','Sign out','Metu','Kaluar'],['Masuk','Sign in','Mlebu','Lebet'],['Daftar akun baru','Create account','Daftar akun anyar','Daptar akun anyar'],['Daftar','List','Daftar','Daptar'],
    ['Lupa password?','Forgot password?','Lali sandi?','Poho sandi?'],['Password (min. 6 karakter)','Password (min. 6 characters)','Sandi (min. 6 aksara)','Sandi (min. 6 aksara)'],['Password minimal 6 karakter.','Password must be at least 6 characters.','Sandi minimal 6 aksara.','Sandi minimal 6 aksara.'],
    ['Email tidak valid.','Invalid email.','Email ora bener.','Email teu valid.'],['Email','Email','Email','Email'],
    ['Isi email dulu, lalu ketuk "Lupa password?".','Enter your email first, then tap "Forgot password?".','Isi email dhisik, banjur pencet "Lali sandi?".','Eusian email heula, tuluy ketok "Poho sandi?".'],
    ['Masuk agar datamu tersimpan aman di cloud, bukan hanya di HP.','Sign in so your data is safely stored in the cloud, not just on your phone.','Mlebu supaya datamu kasimpen aman ing cloud, ora mung ing HP.','Lebet supados data anjeun disimpen aman di cloud, lain ngan di HP.'],
    ['Data tetap aman di cloud dan muncul lagi saat kamu masuk.','Your data stays safe in the cloud and returns when you sign in.','Datamu tetep aman ing cloud lan muncul maneh nalika sampeyan mlebu.','Data anjeun tetep aman di cloud sarta muncul deui basa lebet.'],
    ['Gagal sinkron. Cek koneksi internet.','Sync failed. Check your internet connection.','Gagal sinkron. Cek sambungan internet.','Gagal sinkron. Pariksa sambungan internét.'],['Tersinkron dari database','Synced from database','Wis sinkron saka database','Geus sinkron tina database'],['Sinkron','Sync','Sinkron','Sinkron'],
    ['Batal','Cancel','Batal','Batal'],['Simpan','Save','Simpen','Simpen'],['Hapus','Delete','Busak','Hapus'],['Ubah','Edit','Owah','Robah'],['Tambah','Add','Tambah','Tambih'],['Tutup','Close','Tutup','Tutup'],['Selesai','Done','Rampung','Réngsé'],['Mulai','Start','Miwiti','Mimitian'],['Lihat','View','Delok','Tingali'],['Semua','All','Kabeh','Sadaya'],['Catatan','Notes','Cathetan','Catetan'],['Kalender','Calendar','Kalender','Kalénder'],['Riwayat','History','Riwayat','Riwayat'],['Hari ini','Today','Dina iki','Poé ieu'],['Ketuk','Tap','Pencet','Ketok'],['Kembalikan','Return','Wangsulna','Balikeun'],['Ekspor','Export','Ekspor','Ékspor'],['Pengaturan','Settings','Pangaturan','Pangaturan'],
    ['Sisa','Left','Sisa','Sésa'],['Kurang','Short','Kurang','Kirang'],['Terlambat','Overdue','Telat','Telat'],['Terkumpul','Saved','Kekumpul','Kakumpul'],['Tercapai','Reached','Kecapai','Kahontal'],['Terpakai','Spent','Kanggo','Kapaké'],['Target','Target','Target','Target'],['LUNAS','PAID','LUNAS','LUNAS'],['BELUM','UNPAID','DURUNG','acan'],
    ['Pengeluaran','Expense','Pengeluaran','Pengeluaran'],['Uang masuk','Money in','Dhuwit mlebu','Duit asup'],['Uang keluar','Money out','Dhuwit metu','Duit kaluar'],['Setoran','Deposit','Setoran','Setoran'],['Penarikan','Withdrawal','Penarikan','Panarikan'],['Setor','Deposit','Setor','Setor'],['Tarik','Withdraw','Tarik','Tarik'],
    // hutang
    ['Tambah hutang / piutang','Add debt / receivable','Tambah utang / piutang','Tambih hutang / piutang'],['Saya menerima pinjaman: uang tunai bertambah, riwayat dicatat otomatis.','I received a loan: cash increases, history is recorded automatically.','Aku nampa utangan: dhuwit tunai nambah, riwayat kacathet otomatis.','Abdi narima injeuman: tunai nambih, riwayat dicatet otomatis.'],
    ['Saya meminjamkan uang: uang tunai berkurang, riwayat dicatat otomatis.','I lent money: cash decreases, history is recorded automatically.','Aku nyilihake dhuwit: dhuwit tunai suda, riwayat kacathet otomatis.','Abdi nginjeumkeun duit: tunai ngurang, riwayat dicatet otomatis.'],
    ['Hutang ke','Debt to','Utang marang','Hutang ka'],['Piutang dari','Receivable from','Piutang saka','Piutang ti'],['Pinjam dari','Borrowed from','Nyilih saka','Nginjeum ti'],['Pinjamkan ke','Lend to','Nyilihake marang','Nginjeumkeun ka'],['Bayar hutang ke','Pay debt to','Mbayar utang marang','Mayar hutang ka'],['Terima piutang dari','Receive payment from','Nampa piutang saka','Narima piutang ti'],
    ['Nama orang','Person name','Jeneng wong','Ngaran jalma'],['Jumlah (Rp)','Amount (Rp)','Jumlah (Rp)','Jumlah (Rp)'],['Janji dibayar kapan (opsional)','Promised pay date (optional)','Janji dibayar kapan (opsional)','Jangji dibayar iraha (opsional)'],['Janji bayar','Due','Janji mbayar','Jangji mayar'],['janji bayar','due','janji mbayar','jangji mayar'],
    ['Ditandai lunas','Marked as paid','Ditandhani lunas','Ditandaan lunas'],['Ditandai belum lunas','Marked as unpaid','Ditandhani durung lunas','Ditandaan acan lunas'],['Tandai lunas','Mark as paid','Tandhani lunas','Tandaan lunas'],['Tandai belum lunas','Mark as unpaid','Tandhani durung lunas','Tandaan acan lunas'],['Semua lunas','All paid','Kabeh lunas','Sadaya lunas'],
    ['Bayar cicilan','Pay installment','Mbayar nyicil','Mayar nyicil'],['Riwayat cicilan','Installment history','Riwayat nyicil','Riwayat nyicil'],['Jumlah cicilan (Rp)','Installment amount (Rp)','Jumlah nyicil (Rp)','Jumlah nyicil (Rp)'],['Cicilan dicatat','Installment recorded','Cicilan kacathet','Cicilan dicatet'],['Lunasi sisa','Pay off the rest','Lunasi sisa','Lunasan sésa'],['Setengah','Half','Setengah','Satengah'],['Bayar','Pay','Bayar','Bayar'],['Lunas','Paid off','Lunas','Lunas'],
    ['Sembunyikan yang lunas','Hide paid ones','Singidake sing wis lunas','Sumputkeun nu geus lunas'],['Semua sudah lunas.','Everything is paid off.','Kabeh wis lunas.','Sadayana geus lunas.'],['Matikan "Sembunyikan yang lunas" untuk melihatnya.','Turn off "Hide paid ones" to see them.','Pateni "Singidake sing wis lunas" kanggo ndeleng.','Pareuman "Sumputkeun nu geus lunas" pikeun ningali.'],
    ['Dicicil','Paid','Wis dicicil','Geus dicicil'],['Sudah dibayar','Already paid','Wis dibayar','Geus dibayar'],['Melebihi sisa (','Exceeds remaining (','Ngluwihi sisa (','Ngaleuwihan sésa ('],['Jumlah kurang dari yang sudah dicicil (','Less than already paid (','Kurang saka sing wis dicicil (','Kirang ti nu geus dicicil ('],['Cicil hutang ke','Installment to','Nyicil utang marang','Nyicil hutang ka'],['Terima cicilan dari','Installment from','Nampa cicilan saka','Narima cicilan ti'],['Total','Total','Total','Total'],
    ['Uang tunai berkurang sebesar cicilan, riwayat dicatat otomatis.','Cash decreases by the installment, history recorded automatically.','Dhuwit tunai suda sakjumlahe cicilan, riwayat kacathet otomatis.','Tunai ngurang sakumaha cicilan, riwayat dicatet otomatis.'],['Uang tunai bertambah sebesar cicilan, riwayat dicatat otomatis.','Cash increases by the installment, history recorded automatically.','Dhuwit tunai nambah sakjumlahe cicilan, riwayat kacathet otomatis.','Tunai nambih sakumaha cicilan, riwayat dicatet otomatis.'],['dari','of','saka','tina'],['sisa dari','left of','sisa saka','sésa tina'],
    ['Simpan ke Download','Save to Downloads','Simpen menyang Download','Simpen ka Download'],['Setelah dibuat','After creating','Sawise digawe','Sanggeus dijieun'],['Bagikan','Share','Bagekake','Bagikeun'],['Tersimpan di Download/Keuangan','Saved in Download/Keuangan','Kasimpen ing Download/Keuangan','Disimpen di Download/Keuangan'],['Siap dibagikan','Ready to share','Siap dibagekake','Siap dibagikeun'],
    ['Dipakai beli •','Used to buy •','Dienggo tuku •','Dipaké meuli •'],['Pakai uangku dulu','Use my money first','Nganggo dhuwitku dhisik','Pake duit abdi heula'],['Pakai uangku dulu •','Use my money first •','Nganggo dhuwitku dhisik •','Pake duit abdi heula •'],['Dia ganti uang','They paid me back','Dheweke ngganti dhuwit','Anjeunna ngagentos duit'],['Dia ganti uang •','They paid me back •','Dheweke ngganti dhuwit •','Anjeunna ngagentos duit •'],['Ubah nama','Rename','Owah jeneng','Robah ngaran'],['Ubah nama penitip','Rename person','Owah jeneng sing nitip','Robah ngaran nu nitip'],['Nama baru','New name','Jeneng anyar','Ngaran anyar'],['Nama diubah','Name changed','Jeneng diowahi','Ngaran dirobah'],['Tambah titipan','Add entrusted money','Tambah titipan','Tambih titipan'],
    ['Talangan','Advance','Talangan','Talangan'],['Ganti','Repaid','Ganti','Gentos'],['Talangan dicatat','Advance recorded','Talangan kacathet','Talangan dicatet'],['Penggantian dicatat','Repayment recorded','Penggantian kacathet','Pagentosan dicatet'],['Ubah talangan','Edit advance','Owah talangan','Robah talangan'],['Berutang ke kamu','Owes you','Utang marang kowe','Hutang ka anjeun'],['Berutang','Owes','Utang','Hutang'],['(pakai uangmu dulu)','(you paid first)','(nganggo dhuwitmu dhisik)','(maké duit anjeun heula)'],['Belum mengganti uangmu:','Has not repaid you:','Durung ngganti dhuwitmu:','Acan ngagentos duit anjeun:'],['Ganti uang','Repayment','Ganti dhuwit','Gentos duit'],['Pakai uang sendiri','Used own money','Nganggo dhuwit dhewe','Maké duit sorangan'],['Keterangan (opsional)','Note (optional)','Katrangan (opsional)','Katerangan (opsional)'],['Melebihi utang','Exceeds debt','Ngluwihi utang','Ngaleuwihan hutang'],['Belum ada sisa titipan','No entrusted balance for','Durung ana sisa titipan','Acan aya sésa titipan'],
    ['Izinkan akses penyimpanan dulu, lalu ketuk simpan lagi','Allow storage access first, then tap save again','Ijinake akses panyimpenan dhisik, banjur pencet simpen maneh','Idinan aksés panyimpenan heula, tuluy ketok simpen deui'],
    ['Uang sendiri dipakai lebih dulu, penitip berutang ke kamu.','Your own money is used first, the person owes you.','Dhuwit dhewe dienggo dhisik, sing nitip utang marang kowe.','Duit sorangan dipaké heula, nu nitip hutang ka anjeun.'],
    ['Catat •','Record •','Cathet •','Catet •'],['Catat','Record','Cathet','Catet'],['Beli pakai','Buy with','Tuku nganggo','Meuli maké'],['Uang dia','Their money','Dhuwite dheweke','Duitna anjeunna'],['Uangku dulu','My money first','Dhuwitku dhisik','Duit abdi heula'],
    ['Tip','Tip','Tip','Tip'],['Tip •','Tip •','Tip •','Tip •'],['Tip dari','Tip from','Tip saka','Tip ti'],['Tip dicatat','Tip recorded','Tip kacathet','Tip dicatet'],
    ['Tip untuk dia (Rp, opsional)','Tip for them (Rp, optional)','Tip kanggo dheweke (Rp, opsional)','Tip pikeun anjeunna (Rp, opsional)'],['Tip dari dia (Rp, opsional)','Tip from them (Rp, optional)','Tip saka dheweke (Rp, opsional)','Tip ti anjeunna (Rp, opsional)'],['+ tip','+ tip','+ tip','+ tip'],['termasuk tip','including tip','kalebu tip','kaasup tip'],
    ['Diterima lewat','Received via','Ditampa liwat','Katampa ku'],['Transfer','Transfer','Transfer','Transfer'],
    ['Dicatat lewat','Recorded via','Dicathet liwat','Dicatet ku'],['Transfer tidak dicatat di riwayat Tunai.','Transfers are not recorded in Cash history.','Transfer ora dicathet ing riwayat Tunai.','Transfer teu dicatet di riwayat Tunai.'],['Pilih Transfer atau tambah tunai dulu.','Choose Transfer or add cash first.','Pilih Transfer utawa tambah tunai dhisik.','Pilih Transfer atawa tambih tunai heula.'],
    ['Pakai uang sendiri','Used own money','Nganggo dhuwit dhewe','Maké duit sorangan'],['Sudah diganti','Already repaid','Wis diganti','Geus digentos'],['Masih berutang','Still owed','Isih utang','Masih hutang'],['Ganti','Repaid','Ganti','Gentos'],
    ['Hapus catatan?','Delete record?','Busak cathetan?','Hapus catetan?'],['Catatan di riwayat Tunai tidak ikut terhapus.','Records in Cash history are not deleted.','Cathetan ing riwayat Tunai ora melu kabusak.','Catetan di riwayat Tunai teu milu kahapus.'],['Tanpa nama','No name','Tanpa jeneng','Tanpa ngaran'],
    ['Lunas, uang tunai ikut dicatat','Paid, cash recorded too','Lunas, dhuwit tunai melu kacathet','Lunas, tunai milu dicatet'],['Catat ke uang tunai','Record in cash','Cathet menyang dhuwit tunai','Catet ka tunai'],
    // tabungan
    ['Tujuan tabungan baru','New savings goal','Tujuan tabungan anyar','Tujuan tabungan anyar'],['Nama tujuan (mis. Liburan)','Goal name (e.g. Holiday)','Jeneng tujuan (cth. Preinan)','Ngaran tujuan (contona Liburan)'],['Target (Rp)','Target (Rp)','Target (Rp)','Target (Rp)'],['Setoran awal (Rp, opsional)','Initial deposit (Rp, optional)','Setoran wiwitan (Rp, opsional)','Setoran awal (Rp, opsional)'],['Nabung per hari (Rp, opsional)','Daily saving (Rp, optional)','Nabung saben dina (Rp, opsional)','Nabung per poé (Rp, opsional)'],
    ['Logo tujuan','Goal icon','Logo tujuan','Logo tujuan'],['Ubah tujuan','Edit goal','Owah tujuan','Robah tujuan'],['Hapus tujuan?','Delete goal?','Busak tujuan?','Hapus tujuan?'],['Tujuan ditambah','Goal added','Tujuan ditambahake','Tujuan ditambih'],['Tujuan ditambah, uang tunai ikut dicatat','Goal added, cash recorded too','Tujuan ditambahake, dhuwit tunai melu kacathet','Tujuan ditambih, tunai milu dicatet'],
    ['Belum ada tujuan tabungan.','No savings goals yet.','Durung ana tujuan tabungan.','Acan aya tujuan tabungan.'],['Setor ke tabungan','Deposit to savings','Setor menyang tabungan','Setor ka tabungan'],['Tarik dari tabungan','Withdraw from savings','Tarik saka tabungan','Tarik tina tabungan'],['Setor / Tarik','Deposit / Withdraw','Setor / Tarik','Setor / Tarik'],['Setor / tarik','Deposit / withdraw','Setor / tarik','Setor / tarik'],
    ['Setoran awal tabungan','Initial savings deposit','Setoran wiwitan tabungan','Setoran awal tabungan'],['Setoran awal','Initial deposit','Setoran wiwitan','Setoran awal'],['Setoran dicatat','Deposit recorded','Setoran kacathet','Setoran dicatet'],['Penarikan dicatat','Withdrawal recorded','Penarikan kacathet','Panarikan dicatet'],['Sisa target','Remaining target','Sisa target','Sésa target'],['Sisa saat ini','Current balance','Sisa saiki','Sésa ayeuna'],
    ['Atur nominal per hari untuk melihat estimasi','Set a daily amount to see an estimate','Atur nominal saben dina kanggo ndeleng prakiraan','Atur nominal per poé pikeun ningali estimasi'],['Per hari','Per day','Saben dina','Per poé'],['per hari','per day','saben dina','per poé'],['hari lagi','days left','dina maneh','poé deui'],['hari','days','dina','poé'],['Sejak','Since','Wiwit','Ti'],['sejak','since','wiwit','ti'],['terkumpul','saved','kekumpul','kakumpul'],
    ['Melebihi saldo tujuan ini','Exceeds this goal\'s balance','Ngluwihi saldo tujuan iki','Ngaleuwihan saldo tujuan ieu'],['Gagal: saldo tujuan jadi minus','Failed: goal balance would go negative','Gagal: saldo tujuan dadi minus','Gagal: saldo tujuan jadi minus'],['Saldo tujuan menyesuaikan.','Goal balance adjusts.','Saldo tujuan nyesuaikake.','Saldo tujuan nyaluyukeun.'],['Masukkan target yang valid','Enter a valid target','Lebokna target sing bener','Asupkeun target nu valid'],['Isi nama tujuan','Enter a goal name','Isi jeneng tujuan','Eusian ngaran tujuan'],['Masukkan jumlah yang valid','Enter a valid amount','Lebokna jumlah sing bener','Asupkeun jumlah nu valid'],
    ['Uang tunai berkurang sebesar setoran, riwayat dicatat otomatis.','Cash decreases by the deposit, history recorded automatically.','Dhuwit tunai suda sakjumlahe setoran, riwayat kacathet otomatis.','Tunai ngurang sakumaha setoran, riwayat dicatet otomatis.'],['Uang tunai berkurang sebesar setoran awal, riwayat dicatat otomatis.','Cash decreases by the initial deposit, history recorded automatically.','Dhuwit tunai suda sakjumlahe setoran wiwitan, riwayat kacathet otomatis.','Tunai ngurang sakumaha setoran awal, riwayat dicatet otomatis.'],['Uang tunai bertambah sebesar penarikan, riwayat dicatat otomatis.','Cash increases by the withdrawal, history recorded automatically.','Dhuwit tunai nambah sakjumlahe penarikan, riwayat kacathet otomatis.','Tunai nambih sakumaha panarikan, riwayat dicatet otomatis.'],
    ['Ambil setoran awal dari uang tunai','Take the initial deposit from cash','Jupuk setoran wiwitan saka dhuwit tunai','Candak setoran awal tina tunai'],['Ambil dari uang tunai','Take from cash','Jupuk saka dhuwit tunai','Candak tina tunai'],['Masukkan ke uang tunai','Put into cash','Lebokna menyang dhuwit tunai','Asupkeun ka tunai'],
    // tunai
    ['Total tunai','Total cash','Total dhuwit tunai','Total tunai'],['Tunai + dompet','Cash + wallet','Tunai + dompet','Tunai + dompét'],['Belum ada riwayat tunai.','No cash history yet.','Durung ana riwayat tunai.','Acan aya riwayat tunai.'],['Catat tunai','Record cash','Cathet tunai','Catet tunai'],['Tambah uang','Add money','Tambah dhuwit','Tambih duit'],['Dari mana (mis. gaji, saldo awal)','From where (e.g. salary, opening balance)','Saka ngendi (cth. gaji, saldo wiwitan)','Ti mana (contona gaji, saldo awal)'],['Dibelikan apa (mis. rokok)','Bought for (e.g. cigarettes)','Dituku kanggo apa (cth. rokok)','Dipaké meuli naon (contona roko)'],
    ['Uang tunai berkurang','Cash decreased','Dhuwit tunai suda','Tunai ngurang'],['Uang tunai bertambah','Cash increased','Dhuwit tunai nambah','Tunai nambih'],['Melebihi saldo tunai','Exceeds cash balance','Ngluwihi saldo tunai','Ngaleuwihan saldo tunai'],['Gagal: saldo tunai jadi minus','Failed: cash balance would go negative','Gagal: saldo tunai dadi minus','Gagal: saldo tunai jadi minus'],['Saldo tunai jadi minus','Cash balance would go negative','Saldo tunai dadi minus','Saldo tunai jadi minus'],['Saldo tunai ikut menyesuaikan.','Cash balance adjusts too.','Saldo tunai melu nyesuaikake.','Saldo tunai milu nyaluyukeun.'],['Saldo tunai:','Cash balance:','Saldo tunai:','Saldo tunai:'],['Saldo tunai tidak cukup (','Not enough cash (','Saldo tunai ora cukup (','Saldo tunai teu cukup ('],
    ['Ubah entri','Edit entry','Owah entri','Robah éntri'],['Hapus entri?','Delete entry?','Busak entri?','Hapus éntri?'],['Entri dihapus','Entry deleted','Entri kabusak','Éntri dihapus'],['Entri diperbarui','Entry updated','Entri dianyari','Éntri dilarapkeun'],['Ubah catatan','Edit note','Owah cathetan','Robah catetan'],['Perubahan disimpan','Changes saved','Owah-owahan kasimpen','Parobahan disimpen'],['Catatan ditambah','Note added','Cathetan ditambahake','Catetan ditambih'],['Catatan ditambah, uang tunai ikut dicatat','Note added, cash recorded too','Cathetan ditambahake, dhuwit tunai melu kacathet','Catetan ditambih, tunai milu dicatet'],['Catatan (opsional)','Note (optional)','Cathetan (opsional)','Catetan (opsional)'],['Ketuk entri untuk mengubah atau menghapus','Tap an entry to edit or delete','Pencet entri kanggo ngowahi utawa mbusak','Ketok éntri pikeun ngarobah atawa ngahapus'],['Tidak ada catatan di tanggal ini.','No records on this date.','Ora ana cathetan ing tanggal iki.','Teu aya catetan dina tanggal ieu.'],['Tidak ada catatan.','No records.','Ora ana cathetan.','Teu aya catetan.'],['Belum ada catatan.','No records yet.','Durung ana cathetan.','Acan aya catetan.'],['Belum ada riwayat.','No history yet.','Durung ana riwayat.','Acan aya riwayat.'],
    ['Isi untuk apa uangnya dipakai','Enter what the money was used for','Isi dhuwite kanggo apa','Eusian duitna dipaké pikeun naon'],['Isi beli apa atau untuk apa uangnya','Enter what was bought or what the money is for','Isi tuku apa utawa dhuwite kanggo apa','Eusian meuli naon atawa duitna pikeun naon'],
    // dompet
    ['KEUANGAN • DOMPET','KEUANGAN • WALLET','KEUANGAN • DOMPET','KEUANGAN • DOMPÉT'],['Mulai perjalanan','Start trip','Miwiti lelungan','Mimitian lalampahan'],['Mulai saat kamu bepergian, catat uang yang dibawa dan semua pengeluarannya.','Start when you travel: record the money you bring and all your expenses.','Miwiti nalika lelungan, cathet dhuwit sing digawa lan kabeh pengeluarane.','Mimitian waktos anjeun ngumbara, catet duit nu dibawa jeung sakabéh pengeluaranana.'],
    ['Nama perjalanan (opsional, mis. Ke Jayapura)','Trip name (optional, e.g. To Jayapura)','Jeneng lelungan (opsional, cth. Menyang Jayapura)','Ngaran lalampahan (opsional, contona Ka Jayapura)'],['Uang yang dibawa (Rp)','Money brought (Rp)','Dhuwit sing digawa (Rp)','Duit nu dibawa (Rp)'],['Uang dibawa','Money brought','Dhuwit digawa','Duit dibawa'],['uang bawaan','money brought','dhuwit gawan','duit bawaan'],['Masukkan uang yang dibawa','Enter the money brought','Lebokna dhuwit sing digawa','Asupkeun duit nu dibawa'],
    ['Buru-buru (nominal bawaan tidak dicatat)','Quick mode (amount brought not recorded)','Kesusu (jumlah gawan ora kacathet)','Buru-buru (jumlah bawaan teu dicatet)'],['Mode buru-buru','Quick mode','Mode kesusu','Mode buru-buru'],['Buru-buru','Quick','Kesusu','Buru-buru'],['Nominal uang bawaan tidak dicatat. Hanya pengeluaran dan uang yang kamu dapat di jalan yang dicatat, lalu masuk ke Tunai saat pulang.','The amount brought is not recorded. Only expenses and money you get on the road are recorded, then added to Cash when you return.','Jumlah dhuwit gawan ora kacathet. Mung pengeluaran lan dhuwit sing ditampa ing dalan sing kacathet, banjur mlebu Tunai nalika mulih.','Jumlah duit bawaan teu dicatet. Ngan pengeluaran jeung duit nu katampa di jalan nu dicatet, tuluy asup ka Tunai basa balik.'],
    ['Diambil dari uang tunai, jadi total tunai berkurang selama perjalanan. Saldo tunai:','Taken from cash, so total cash decreases during the trip. Cash balance:','Dijupuk saka dhuwit tunai, dadi total tunai suda sajrone lelungan. Saldo tunai:','Dicandak tina tunai, jadi total tunai ngurang salila lalampahan. Saldo tunai:'],['Perjalanan dimulai, total tunai berkurang','Trip started, total cash decreased','Lelungan diwiwiti, total tunai suda','Lalampahan dimimitian, total tunai ngurang'],['Perjalanan dimulai, catat pengeluaranmu saja','Trip started, just record your expenses','Lelungan diwiwiti, cathet pengeluaranmu wae','Lalampahan dimimitian, catet pengeluaran anjeun wungkul'],
    ['Catat dompet','Record wallet','Cathet dompet','Catet dompét'],['Uang sendiri','Own money','Dhuwit dhewe','Duit sorangan'],['Uang titipan','Entrusted money','Dhuwit titipan','Duit titipan'],['Titipan','Entrusted','Titipan','Titipan'],['Terima titipan','Receive entrusted money','Nampa titipan','Narima titipan'],['Nama yang menitip (mis. Budi)','Name of the person (e.g. Budi)','Jeneng sing nitip (cth. Budi)','Ngaran nu nitip (contona Budi)'],['Titip apa (mis. beli rokok)','Entrusted for (e.g. buy cigarettes)','Nitip apa (cth. tuku rokok)','Nitip naon (contona meuli roko)'],['Dipakai untuk apa (mis. makan siang)','Used for (e.g. lunch)','Dienggo kanggo apa (cth. nedha awan)','Dipaké pikeun naon (contona dahar beurang)'],['Beli apa (mis. makan siang)','Bought what (e.g. lunch)','Tuku apa (cth. nedha awan)','Meuli naon (contona dahar beurang)'],['Dari mana (mis. transfer, ATM)','From where (e.g. transfer, ATM)','Saka ngendi (cth. transfer, ATM)','Ti mana (contona transfer, ATM)'],
    ['Isi nama yang menitip','Enter the name of the person','Isi jeneng sing nitip','Eusian ngaran nu nitip'],['Isi titip apa (mis. beli rokok)','Enter what was entrusted (e.g. buy cigarettes)','Isi nitip apa (cth. tuku rokok)','Eusian nitip naon (contona meuli roko)'],['Isi nama dulu','Enter a name first','Isi jeneng dhisik','Eusian ngaran heula'],
    ['Belum ada uang titipan.','No entrusted money yet.','Durung ana dhuwit titipan.','Acan aya duit titipan.'],['Ketuk + untuk mencatat uang dari yang menitip.','Tap + to record money from the person.','Pencet + kanggo nyathet dhuwit saka sing nitip.','Ketok + pikeun nyatet duit ti nu nitip.'],['Uang ini tidak masuk ke Tunai.','This money does not go into Cash.','Dhuwit iki ora mlebu Tunai.','Duit ieu teu asup ka Tunai.'],
    ['Dipakai atau dikembalikan','Used or returned','Dienggo utawa dibalekake','Dipaké atawa dibalikeun'],['Dipakai beli','Used to buy','Dienggo tuku','Dipaké meuli'],['Dikembalikan','Returned','Dibalekake','Dibalikeun'],['Kembalikan titipan','Return entrusted money','Balekake titipan','Balikeun titipan'],['Jumlah dikembalikan (Rp)','Amount returned (Rp)','Jumlah sing dibalekake (Rp)','Jumlah nu dibalikeun (Rp)'],['Titipan dikembalikan','Entrusted money returned','Titipan dibalekake','Titipan dibalikeun'],['Sisa titipan','Entrusted left','Sisa titipan','Sésa titipan'],['Sisa titipan belum terpakai','Unused entrusted left','Sisa titipan durung dienggo','Sésa titipan acan dipaké'],['Total titipan belum terpakai','Total unused entrusted','Total titipan durung dienggo','Total titipan acan dipaké'],['Total titipan:','Total entrusted:','Total titipan:','Total titipan:'],['Titipan yang belum terpakai, kembalikan ke:','Unused entrusted money, return to:','Titipan sing durung dienggo, balekake marang:','Titipan nu acan dipaké, balikeun ka:'],['yang belum terpakai:','unused:','sing durung dienggo:','nu acan dipaké:'],['Total diterima','Total received','Total ditampa','Total katampa'],
    ['Pemakaian titipan dicatat','Use of entrusted money recorded','Panggunaan titipan kacathet','Pamakéan titipan dicatet'],['Uang titipan dicatat','Entrusted money recorded','Dhuwit titipan kacathet','Duit titipan dicatet'],['Pengeluaran dicatat','Expense recorded','Pengeluaran kacathet','Pengeluaran dicatet'],['Uang masuk dicatat','Money in recorded','Dhuwit mlebu kacathet','Duit asup dicatet'],['Uang keluar dicatat','Money out recorded','Dhuwit metu kacathet','Duit kaluar dicatet'],['Uang ditambahkan','Money added','Dhuwit ditambahake','Duit ditambihkeun'],['Ubah titipan','Edit entrusted','Owah titipan','Robah titipan'],
    ['Melebihi sisa dompet','Exceeds wallet balance','Ngluwihi sisa dompet','Ngaleuwihan sésa dompét'],['Melebihi sisa titipan (','Exceeds entrusted balance (','Ngluwihi sisa titipan (','Ngaleuwihan sésa titipan ('],['Melebihi titipan','Exceeds entrusted money','Ngluwihi titipan','Ngaleuwihan titipan'],['Sisa dompet jadi minus','Wallet balance would go negative','Sisa dompet dadi minus','Sésa dompét jadi minus'],['Sisa dompet ikut menyesuaikan.','Wallet balance adjusts too.','Sisa dompet melu nyesuaikake.','Sésa dompét milu nyaluyukeun.'],['Sisa dompet:','Wallet left:','Sisa dompet:','Sésa dompét:'],['Sisa dompet','Wallet left','Sisa dompet','Sésa dompét'],['Terpakai:','Spent:','Kanggo:','Kapaké:'],
    ['Selesai pulang?','Finish trip?','Rampung mulih?','Réngsé balik?'],['Selesai pulang','Finish trip','Rampung mulih','Réngsé balik'],['Sisa saat pulang','Left on return','Sisa nalika mulih','Sésa basa balik'],['Sisa uang yang masuk ke Tunai','Remaining money going to Cash','Sisa dhuwit sing mlebu Tunai','Sésa duit nu asup ka Tunai'],['Selisih yang masuk ke Tunai (pemasukan - pengeluaran)','Difference going to Cash (income - expenses)','Selisih sing mlebu Tunai (pemasukan - pengeluaran)','Bédana nu asup ka Tunai (pamasukan - pengeluaran)'],
    ['catatan perjalanan ikut masuk ke riwayat Tunai. Perjalanan ini disimpan di riwayat perjalanan, lalu dompet dikosongkan.','trip notes are added to Cash history. This trip is saved in trip history, then the wallet is emptied.','cathetan lelungan melu mlebu riwayat Tunai. Lelungan iki disimpen ing riwayat lelungan, banjur dompet dikosongake.','catetan lalampahan milu asup ka riwayat Tunai. Lalampahan ieu disimpen di riwayat lalampahan, tuluy dompét dikosongkeun.'],['Selamat datang kembali, riwayat dan sisa sudah masuk ke Tunai','Welcome back, history and balance have gone into Cash','Wilujeng rawuh maneh, riwayat lan sisa wis mlebu Tunai','Wilujeng sumping deui, riwayat jeung sésa geus asup ka Tunai'],
    ['Riwayat Perjalanan','Trip History','Riwayat Lelungan','Riwayat Lalampahan'],['Riwayat perjalanan','Trip history','Riwayat lelungan','Riwayat lalampahan'],['Hapus riwayat perjalanan?','Delete trip history?','Busak riwayat lelungan?','Hapus riwayat lalampahan?'],['Riwayat perjalanan dihapus','Trip history deleted','Riwayat lelungan kabusak','Riwayat lalampahan dihapus'],['Belum ada perjalanan yang selesai.','No finished trips yet.','Durung ana lelungan sing rampung.','Acan aya lalampahan nu réngsé.'],['Tidak ada perjalanan.','No trip.','Ora ana lelungan.','Teu aya lalampahan.'],['Perjalanan','Trip','Lelungan','Lalampahan'],['(masih berjalan)','(ongoing)','(isih mlaku)','(masih lumangsung)'],['Riwayat Uang Sendiri','Own Money History','Riwayat Dhuwit Dhewe','Riwayat Duit Sorangan'],['Riwayat Titipan •','Entrusted History •','Riwayat Titipan •','Riwayat Titipan •'],['Riwayat •','History •','Riwayat •','Riwayat •'],['Titipan •','Entrusted •','Titipan •','Titipan •'],
    ['Ekspor riwayat','Export history','Ekspor riwayat','Ékspor riwayat'],['Ekspor PNG atau PDF','Export PNG or PDF','Ekspor PNG utawa PDF','Ékspor PNG atawa PDF'],['Semua dalam satu perjalanan','Everything in one trip','Kabeh ing sak lelungan','Sadayana dina hiji lalampahan'],['Tema hasil ekspor','Export theme','Tema asil ekspor','Téma hasil ékspor'],['Periode','Period','Wektu','Période'],['Gagal ekspor:','Export failed:','Gagal ekspor:','Gagal ékspor:'],['Gagal membuat gambar:','Failed to create image:','Gagal nggawe gambar:','Gagal nyieun gambar:'],['Gagal memuat:','Failed to load:','Gagal nggawa:','Gagal ngamuat:'],['Gagal menyimpan:','Failed to save:','Gagal nyimpen:','Gagal nyimpen:'],['Dibuat dengan Keuangan •','Made with Keuangan •','Digawe nganggo Keuangan •','Dijieun ku Keuangan •'],['Semua saldo','All balances','Kabeh saldo','Sadaya saldo'],
    // tema & pengaturan
    ['Sistem','System','Sistem','Sistem'],['Tema gelap','Dark theme','Tema peteng','Téma poék'],['Tema terang','Light theme','Tema padhang','Téma caang'],['Gelap','Dark','Peteng','Poék'],['Terang','Light','Padhang','Caang'],['Tema','Theme','Tema','Téma'],['Mode','Mode','Mode','Mode'],
    ['Tema aplikasi','App theme','Tema aplikasi','Téma aplikasi'],['Tema widget','Widget theme','Tema widget','Téma widget'],['Bahasa','Language','Basa','Basa'],['Bahasa diganti','Language changed','Basa diganti','Basa diganti'],['Widget di layar utama mengikuti pilihan ini.','Home screen widgets follow this choice.','Widget ing layar utama manut pilihan iki.','Widget di layar utama nuturkeun pilihan ieu.'],
    ['untuk menambah hutang atau piutang.','to add a debt or receivable.','kanggo nambah utang utawa piutang.','pikeun nambihan hutang atawa piutang.'],['untuk menambah.','to add.','kanggo nambah.','pikeun nambihan.'],['untuk mencatat uang masuk atau keluar.','to record money in or out.','kanggo nyathet dhuwit mlebu utawa metu.','pikeun nyatet duit asup atawa kaluar.']
    // sedekah & pelanggan
    ,["Sedekah","Charity","Sedekah","Sidekah"],
    ["Pelanggan","Customers","Pelanggan","Palanggan"],
    ["Total sedekah","Total charity","Gunggung sedekah","Jumlah sidekah"],
    ["Dalam daftar","In list","Ing daftar","Dina daptar"],
    ["Daftar hilang otomatis setelah","List hides automatically after","Daftar ilang otomatis sawise","Daptar leungit otomatis saatos"],
    ["Belum ada sedekah.","No charity yet.","Durung ana sedekah.","Teu acan aya sidekah."],
    ["untuk mencatat.","to record one.","kanggo nyathet.","kanggo nyatet."],
    ["hilang dalam","hides in","ilang ing","leungit dina"],
    ["Catat sedekah","Record charity","Cathet sedekah","Catet sidekah"],
    ["Untuk siapa / untuk apa (opsional)","For whom / what for (optional)","Kanggo sapa / kanggo apa (opsional)","Kanggo saha / kanggo naon (opsional)"],
    ["Sedekah dicatat","Charity recorded","Sedekah dicathet","Sidekah dicatet"],
    ["Daftar sedekah disembunyikan setelah jangka waktu ini. Uang yang sudah dikeluarkan tetap berkurang dari tunai, dan catatannya tetap tersimpan.","Charity entries are hidden after this period. The money stays deducted from cash, and the records are kept.","Daftar sedekah didhelikake sawise wektu iki. Dhuwit sing wis metu tetep nyuda tunai, lan cathetane tetep kasimpen.","Daptar sidekah disumputkeun saatos waktu ieu. Artos nu parantos kaluar tetep ngirangan tunai, sareng catetanana tetep disimpen."],
    ["Daftar sedekah hilang setelah","Hide charity entries after","Daftar sedekah ilang sawise","Daptar sidekah leungit saatos"],
    ["Lama","Duration","Suwene","Lilana"],
    ["menit","minute(s)","menit","menit"],
    ["jam","hour(s)","jam","jam"],
    ["minggu","week(s)","minggu","minggu"],
    ["bulan (30 hari)","months (30 days)","sasi (30 dina)","bulan (30 poe)"],
    ["bulan","month(s)","sasi","bulan"],
    ["Isi lama yang valid (maksimal 3650 hari)","Enter a valid duration (up to 3650 days)","Isi suwene sing bener (paling akeh 3650 dina)","Eusian lilana nu leres (maksimal 3650 poe)"],
    ["Pengaturan disimpan","Settings saved","Setelan disimpen","Setelan disimpen"],
    ["Cari nama, nomor, atau catatan","Search name, number, or note","Goleki jeneng, nomer, utawa cathetan","Teangan ngaran, nomer, atawa catetan"],
    ["Belum ada kategori.","No categories yet.","Durung ana kategori.","Teu acan aya kategori."],
    ["untuk membuat, misalnya Nomor HP atau Token Listrik.","to create one, e.g. Phone Numbers or Electricity Tokens.","kanggo nggawe, upamane Nomer HP utawa Token Listrik.","kanggo ngadamel, contona Nomer HP atawa Token Listrik."],
    ["Tidak ada yang cocok.","No matches.","Ora ana sing cocog.","Teu aya nu cocog."],
    ["Belum ada data di kategori ini.","No data in this category yet.","Durung ana data ing kategori iki.","Teu acan aya data dina kategori ieu."],
    ["Menu kategori","Category menu","Menu kategori","Menu kategori"],
    ["Salin nomor","Copy number","Salin nomer","Salin nomer"],
    ["Nomor disalin","Number copied","Nomer disalin","Nomer disalin"],
    ["Gagal menyalin","Copy failed","Gagal nyalin","Gagal nyalin"],
    ["Ubah kategori","Edit category","Owahi kategori","Robah kategori"],
    ["Kategori baru","New category","Kategori anyar","Kategori anyar"],
    ["Ikon kategori","Category icon","Ikon kategori","Ikon kategori"],
    ["Nama kategori (mis. Nomor HP)","Category name (e.g. Phone Numbers)","Jeneng kategori (upamane Nomer HP)","Ngaran kategori (contona Nomer HP)"],
    ["Isi nama kategori","Enter a category name","Isi jeneng kategori","Eusian ngaran kategori"],
    ["Kategori itu sudah ada","That category already exists","Kategori kuwi wis ana","Kategori eta tos aya"],
    ["Kategori dibuat","Category created","Kategori digawe","Kategori didamel"],
    ["Hapus kategori?","Delete category?","Busak kategori?","Hapus kategori?"],
    ["Hapus kategori","Delete category","Busak kategori","Hapus kategori"],
    ["Semua data di dalam","All data inside","Kabeh data ing","Sadaya data di"],
    ["ikut terhapus.","will be deleted too.","melu kabusak.","ngiring kahapus."],
    ["Kategori dihapus","Category deleted","Kategori dibusak","Kategori dihapus"],
    ["Nama (mis. Mama, Kantor)","Name (e.g. Mom, Office)","Jeneng (upamane Ibu, Kantor)","Ngaran (contona Mamah, Kantor)"],
    ["Nomor atau ID pelanggan","Number or customer ID","Nomer utawa ID pelanggan","Nomer atawa ID palanggan"],
    ["Ubah data","Edit entry","Owahi data","Robah data"],
    ["Tambah data","Add entry","Tambah data","Tambih data"],
    ["Isi nama","Enter a name","Isi jeneng","Eusian ngaran"],
    ["Isi nomor atau ID pelanggan","Enter a number or customer ID","Isi nomer utawa ID pelanggan","Eusian nomer atawa ID palanggan"],
    ["Data ditambahkan","Entry added","Data ditambahake","Data ditambihkeun"],
    ["Hapus data?","Delete entry?","Busak data?","Hapus data?"],
    ["Data pelanggan ini akan dihapus.","This customer entry will be deleted.","Data pelanggan iki bakal dibusak.","Data palanggan ieu bade dihapus."],
    ["Data dihapus","Entry deleted","Data dibusak","Data dihapus"]
  ];
  var IDX = { id: 0, en: 1, jv: 2, su: 3 };
  var lang = 'id', maps = {}, rx = {}, orig = new WeakMap(), origAttr = new WeakMap(), busy = false;

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function build(l) {
    var i = IDX[l], m = {}, keys = [];
    L.forEach(function (r) { if (r[0] !== r[i]) { m[r[0]] = r[i]; keys.push(r[0]); } });
    keys.sort(function (a, b) { return b.length - a.length; });
    maps[l] = m;
    // batas kata hanya dipasang bila ujung kunci berupa huruf
    rx[l] = new RegExp(keys.map(function (k) {
      return (/^\p{L}/u.test(k) ? '(?<![\\p{L}\\p{N}])' : '') + esc(k) + (/\p{L}$/u.test(k) ? '(?![\\p{L}\\p{N}])' : '');
    }).join('|'), 'gu');
  }
  function tr(s) {
    if (lang === 'id' || !s || !/\S/.test(s)) return s;
    if (!maps[lang]) build(lang);
    var m = maps[lang];
    if (m[s.trim()]) return s.replace(s.trim(), m[s.trim()]);
    return s.replace(rx[lang], function (k) { return m[k]; });
  }
  window.tx = tr;

  function doNode(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode && n.parentNode.nodeName;
      if (p === 'SCRIPT' || p === 'STYLE') return;
      var o = orig.get(n);
      if (o === undefined || (n.nodeValue !== o.out)) { o = { src: n.nodeValue, out: null }; orig.set(n, o); }
      var out = tr(o.src);
      o.out = out;
      if (n.nodeValue !== out) n.nodeValue = out;
    } else if (n.nodeType === 1) {
      ['placeholder', 'title', 'aria-label'].forEach(function (a) {
        if (!n.hasAttribute(a)) return;
        var rec = origAttr.get(n) || {}, cur = n.getAttribute(a);
        if (!rec[a] || rec[a].out !== cur) rec[a] = { src: cur, out: null };
        rec[a].out = tr(rec[a].src);
        origAttr.set(n, rec);
        if (cur !== rec[a].out) n.setAttribute(a, rec[a].out);
      });
      for (var c = n.firstChild; c; c = c.nextSibling) doNode(c);
    }
  }
  function run(root) { busy = true; try { doNode(root || document.body); } finally { busy = false; } }

  new MutationObserver(function (list) {
    if (busy) return;
    busy = true;
    try {
      list.forEach(function (m) {
        if (m.type === 'characterData') doNode(m.target);
        else if (m.type === 'attributes') doNode(m.target);
        else m.addedNodes.forEach(doNode);
      });
    } finally { busy = false; }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });

  // Teks yang digambar di kanvas ekspor juga ikut diterjemahkan.
  var P = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (P) {
    var ft = P.fillText, mt = P.measureText;
    P.fillText = function (t) { arguments[0] = tr(String(t)); return ft.apply(this, arguments); };
    P.measureText = function (t) { return mt.call(this, tr(String(t))); };
  }

  window.setLang = function (l) {
    if (!(l in IDX)) l = 'id';
    lang = l;
    document.documentElement.lang = l === 'en' ? 'en-US' : l;
    if (document.body) run(document.body);
  };
  window.getLang = function () { return lang; };
})();
