'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface SuratGadai {
  id: number;
  nomor_kredit: string;
  hari_gadai: string;
  tanggal_gadai: string;
  nominal_diterima: number;
  nama_penggadai: string;
  tanggal_jatuh_tempo: string;
  created_at: string;
}

export default function HalamanGadai() {
  const [nomorKredit, setNomorKredit] = useState('');
  const [tanggalGadai, setTanggalGadai] = useState('');
  const [nominal, setNominal] = useState('');
  const [namaPenggadai, setNamaPenggadai] = useState('');
  const [tanggalJatuhTempo, setTanggalJatuhTempo] = useState('');

  const [daftarGadai, setDaftarGadai] = useState<SuratGadai[]>([]);
  const [editId, setEditId] = useState<number | null>(null);
  const [hapusId, setHapusId] = useState<number | null>(null);

  const [loadingSimpan, setLoadingSimpan] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingHapusId, setLoadingHapusId] = useState<number | null>(null);
  const [pesan, setPesan] = useState<{ tipe: 'sukses' | 'error'; teks: string } | null>(null);

  const ambilDataGadai = useCallback(async () => {
    setLoadingData(true);
    const { data, error } = await supabase
      .from('surat_bukti_gadai')
      .select('*')
      .order('tanggal_jatuh_tempo', { ascending: true })
      .order('created_at', { ascending: true });

    if (!error && data) {
      setDaftarGadai(data);
    }
    setLoadingData(false);
  }, []);

  useEffect(() => {
    ambilDataGadai();
  }, [ambilDataGadai]);

  const dapatkanNamaHari = (tanggal: string) => {
    if (!tanggal) return '';
    const date = new Date(`${tanggal}T00:00:00`);
    return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
  };

  const hariGadai = dapatkanNamaHari(tanggalGadai);

  const formatInputRupiah = (angka: string) => {
    const bersih = angka.replace(/\D/g, '');
    if (!bersih) return '';
    return new Intl.NumberFormat('id-ID').format(Number(bersih));
  };

  const formatAngkaRupiah = (angka: number) => {
    return new Intl.NumberFormat('id-ID').format(angka);
  };

  const formatTanggalIndo = (tanggal: string) => {
    const date = new Date(`${tanggal}T00:00:00`);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  };

  const totalNominalDiterima = daftarGadai.reduce(
    (total, item) => total + Number(item.nominal_diterima || 0),
    0
  );

  const tanggalTidakValid =
    Boolean(tanggalGadai) &&
    Boolean(tanggalJatuhTempo) &&
    tanggalJatuhTempo < tanggalGadai;

  const resetForm = () => {
    setEditId(null);
    setNomorKredit('');
    setTanggalGadai('');
    setNominal('');
    setNamaPenggadai('');
    setTanggalJatuhTempo('');
  };

  const mulaiEdit = (item: SuratGadai) => {
    setPesan(null);
    setHapusId(null);
    setEditId(item.id);
    setNomorKredit(item.nomor_kredit);
    setNamaPenggadai(item.nama_penggadai);
    setTanggalGadai(item.tanggal_gadai);
    setNominal(String(item.nominal_diterima));
    setTanggalJatuhTempo(item.tanggal_jatuh_tempo);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const batalEdit = () => {
    setPesan(null);
    resetForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesan(null);

    const nominalAngka = Number(nominal.replace(/\D/g, ''));

    if (nominalAngka <= 0) {
      setPesan({ tipe: 'error', teks: 'Nominal uang yang diterima harus lebih dari Rp 0.' });
      return;
    }

    if (tanggalTidakValid) {
      setPesan({
        tipe: 'error',
        teks: 'Tanggal jatuh tempo tidak boleh lebih awal dari tanggal gadai.',
      });
      return;
    }

    setLoadingSimpan(true);

    const payload = {
      nomor_kredit: nomorKredit.trim(),
      hari_gadai: hariGadai,
      tanggal_gadai: tanggalGadai,
      nominal_diterima: nominalAngka,
      nama_penggadai: namaPenggadai.trim(),
      tanggal_jatuh_tempo: tanggalJatuhTempo,
    };

    if (editId !== null) {
      const { error } = await supabase
        .from('surat_bukti_gadai')
        .update(payload)
        .eq('id', editId);

      setLoadingSimpan(false);

      if (error) {
        setPesan({
          tipe: 'error',
          teks:
            error.code === '23505'
              ? `Nomor kredit "${nomorKredit.trim()}" sudah digunakan pada data lain.`
              : `Gagal memperbarui data: ${error.message}`,
        });
        return;
      }

      setPesan({ tipe: 'sukses', teks: 'Data surat bukti gadai berhasil diperbarui.' });
      resetForm();
      ambilDataGadai();
    } else {
      const { error } = await supabase.from('surat_bukti_gadai').insert([payload]);

      setLoadingSimpan(false);

      if (error) {
        setPesan({
          tipe: 'error',
          teks:
            error.code === '23505'
              ? `Nomor kredit "${nomorKredit.trim()}" sudah terdaftar di sistem.`
              : `Gagal menyimpan data: ${error.message}`,
        });
        return;
      }

      setPesan({ tipe: 'sukses', teks: 'Data surat bukti gadai berhasil disimpan.' });
      resetForm();
      ambilDataGadai();
    }
  };

  const konfirmasiHapus = async (id: number) => {
    setPesan(null);
    setLoadingHapusId(id);

    const { error } = await supabase.from('surat_bukti_gadai').delete().eq('id', id);

    setLoadingHapusId(null);
    setHapusId(null);

    if (error) {
      setPesan({ tipe: 'error', teks: `Gagal menghapus data: ${error.message}` });
      return;
    }

    if (editId === id) {
      resetForm();
    }

    setPesan({ tipe: 'sukses', teks: 'Data surat bukti gadai berhasil dihapus.' });
    ambilDataGadai();
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-between py-10 px-4 text-slate-900">
      <div className="max-w-4xl w-full mx-auto space-y-8">
        {/* Form Input / Edit */}
        <section className="max-w-lg mx-auto bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-xl font-semibold text-slate-900">
              {editId !== null ? 'Edit Surat Bukti Gadai' : 'Input Surat Bukti Gadai'}
            </h1>
            {editId !== null && (
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                Mode Edit
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mb-6">
            {editId !== null
              ? 'Ubah data di bawah ini lalu simpan perubahan.'
              : 'Lengkapi data di bawah ini sesuai dengan dokumen surat bukti gadai.'}
          </p>

          {pesan && (
            <div
              className={`mb-5 p-3.5 rounded-lg text-sm ${
                pesan.tipe === 'sukses'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {pesan.teks}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="nomorKredit" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nomor Kredit
              </label>
              <input
                id="nomorKredit"
                type="text"
                required
                placeholder="Contoh: SBG-2026-00142"
                value={nomorKredit}
                onChange={(e) => setNomorKredit(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="namaPenggadai" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nama yang Gadai
              </label>
              <input
                id="namaPenggadai"
                type="text"
                required
                placeholder="Nama lengkap nasabah"
                value={namaPenggadai}
                onChange={(e) => setNamaPenggadai(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tanggalGadai" className="block text-sm font-medium text-slate-700 mb-1.5">
                Tanggal Gadai
              </label>
              <input
                id="tanggalGadai"
                type="date"
                required
                value={tanggalGadai}
                onChange={(e) => setTanggalGadai(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {hariGadai && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Hari gadai: <span className="font-medium text-slate-700">{hariGadai}</span>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="nominal" className="block text-sm font-medium text-slate-700 mb-1.5">
                Nominal Uang yang Diterima (Rp)
              </label>
              <input
                id="nominal"
                type="text"
                inputMode="numeric"
                required
                placeholder="Contoh: 2.500.000"
                value={formatInputRupiah(nominal)}
                onChange={(e) => setNominal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tanggalJatuhTempo" className="block text-sm font-medium text-slate-700 mb-1.5">
                Tanggal Jatuh Tempo
              </label>
              <input
                id="tanggalJatuhTempo"
                type="date"
                required
                min={tanggalGadai || undefined}
                value={tanggalJatuhTempo}
                onChange={(e) => setTanggalJatuhTempo(e.target.value)}
                className={`w-full rounded-lg border px-3.5 py-2 text-slate-900 focus:outline-none ${
                  tanggalTidakValid
                    ? 'border-red-400 focus:border-red-600'
                    : 'border-slate-300 focus:border-blue-600'
                }`}
              />
              {tanggalTidakValid && (
                <p className="mt-1.5 text-xs text-red-600">
                  Tanggal jatuh tempo harus sama atau setelah tanggal gadai.
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="submit"
                disabled={loadingSimpan || tanggalTidakValid}
                className="flex-1 rounded-lg bg-blue-600 py-2.5 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loadingSimpan
                  ? 'Menyimpan...'
                  : editId !== null
                  ? 'Simpan Perubahan'
                  : 'Simpan Surat Bukti Gadai'}
              </button>

              {editId !== null && (
                <button
                  type="button"
                  onClick={batalEdit}
                  className="rounded-lg border border-slate-300 bg-white py-2.5 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Tabel Data Tersimpan & Total */}
        <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Data Surat Bukti Gadai Tersimpan ({daftarGadai.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik Edit untuk mengubah data atau Hapus untuk menghapus baris.
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-2.5">
              <span className="block text-xs text-blue-700">Total Uang Diterima</span>
              <span className="text-base font-bold text-blue-900">
                Rp {formatAngkaRupiah(totalNominalDiterima)}
              </span>
            </div>
          </div>

          {loadingData ? (
            <p className="text-sm text-slate-500">Memuat data...</p>
          ) : daftarGadai.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada data yang diinput.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-medium">No. Kredit</th>
                    <th className="py-2.5 px-3 font-medium">Nama</th>
                    <th className="py-2.5 px-3 font-medium">Hari & Tgl Gadai</th>
                    <th className="py-2.5 px-3 font-medium">Nominal</th>
                    <th className="py-2.5 px-3 font-medium">Jatuh Tempo</th>
                    <th className="py-2.5 px-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {daftarGadai.map((item) => (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50 ${
                        editId === item.id ? 'bg-amber-50/60' : ''
                      }`}
                    >
                      <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {item.nomor_kredit}
                      </td>
                      <td className="py-3 px-3 text-slate-700">{item.nama_penggadai}</td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {item.hari_gadai}, {formatTanggalIndo(item.tanggal_gadai)}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        Rp {formatAngkaRupiah(item.nominal_diterima)}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {formatTanggalIndo(item.tanggal_jatuh_tempo)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        {hapusId === item.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={loadingHapusId === item.id}
                              onClick={() => konfirmasiHapus(item.id)}
                              className="text-xs font-medium text-white bg-red-600 hover:bg-red-700 px-2.5 py-1 rounded cursor-pointer disabled:opacity-50"
                            >
                              {loadingHapusId === item.id ? 'Menghapus...' : 'Yakin?'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setHapusId(null)}
                              className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded border border-slate-300 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => mulaiEdit(item)}
                              className="text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setHapusId(item.id)}
                              className="text-xs font-medium text-red-600 hover:text-red-800 cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
                    <td colSpan={3} className="py-3 px-3 text-right">
                      Total Keseluruhan Nominal:
                    </td>
                    <td colSpan={3} className="py-3 px-3 text-blue-700 whitespace-nowrap">
                      Rp {formatAngkaRupiah(totalNominalDiterima)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Footer */}
      <footer className="mt-12 text-center text-sm text-slate-500">
        Averroes 2026
      </footer>
    </main>
  );
}