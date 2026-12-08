# Flutter

Panduan konfigurasi Firebase dan penyimpanan data dari Cloud Firestore menggunakan `SharedPreferences` pada aplikasi Flutter.

---

## Daftar Isi

- [Persiapan Package](#persiapan-package)
- [Konfigurasi Firebase pada `main.dart`](#konfigurasi-firebase-pada-maindart)
- [Konfigurasi `initFirestore`](#konfigurasi-initfirestore)
- [Mengambil Data Collection dan Menyimpannya ke `SharedPreferences`](#mengambil-data-collection-dan-menyimpannya-ke-sharedpreferences)
- [Mengambil dan Menggunakan Data dari `SharedPreferences`](#mengambil-dan-menggunakan-data-dari-sharedpreferences)
- [Contoh Alur Lengkap](#contoh-alur-lengkap)
- [Troubleshoot](#troubleshoot)

---

## Persiapan Package

Tambahkan package berikut pada `pubspec.yaml`:

```yaml
dependencies:
  flutter:
    sdk: flutter
  firebase_core: ^latest
  cloud_firestore: ^latest
  shared_preferences: ^latest
```

Kemudian jalankan:

```bash
flutter pub get
```

::: warning Version package
Ganti `^latest` dengan versi package yang kompatibel dengan versi Flutter dan Dart proyek. Gunakan `flutter pub add firebase_core cloud_firestore shared_preferences` untuk memasang versi yang direkomendasikan.
:::

---

## Konfigurasi Firebase pada `main.dart`

Inisialisasi Firebase dilakukan sebelum aplikasi dijalankan agar instance Firebase sudah tersedia untuk widget dan service.

```dart
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

import 'firebase_options.dart';
import 'app.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );

  runApp(const MyApp());
}
```

Untuk membuat file `firebase_options.dart`, jalankan:

```bash
flutter pub add firebase_core
dart pub global activate flutterfire_cli
flutterfire configure
```

::: tip Android dan iOS
`flutterfire configure` akan membantu membuat konfigurasi Firebase untuk platform Android, iOS, Web, dan platform lainnya. Pastikan Firebase project yang dipilih sudah memiliki aplikasi Android/iOS.
:::

Struktur `main.dart` yang disarankan:

```text
lib/
├── main.dart
├── firebase_options.dart
├── app.dart
└── services/
    └── firestore_service.dart
```

---

## Konfigurasi `initFirestore`

`initFirestore` adalah fungsi untuk mempersiapkan instance Cloud Firestore dan memulai proses pengambilan data. Simpan fungsi ini pada sebuah service agar mudah digunakan di seluruh aplikasi.

```dart
// lib/services/firestore_service.dart
import 'dart:convert';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:shared_preferences/shared_preferences.dart';

class FirestoreService {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;

  /// Mengambil seluruh dokumen dari collection dan menyimpannya
  /// ke SharedPreferences dalam format JSON.
  Future<List<Map<String, dynamic>>> initFirestore(
    String collectionName,
  ) async {
    final snapshot = await _firestore.collection(collectionName).get();

    final data = snapshot.docs.map((doc) {
      return <String, dynamic>{
        'id': doc.id,
        ...doc.data(),
      };
    }).toList();

    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(collectionName, jsonEncode(data));

    return data;
  }
}
```

Contoh penggunaan:

```dart
final firestoreService = FirestoreService();

final users = await firestoreService.initFirestore('users');
print(users);
```

::: tip Pemilihan metode mengambil data
- Gunakan `get()` untuk mengambil data satu kali.
- Gunakan `snapshots()` jika data harus diperbarui secara real-time.
- Gunakan query dengan `where`, `orderBy`, atau `limit` jika data yang diperlukan tidak perlu diambil semuanya.
:::

---

## Mengambil Data Collection dan Menyimpannya ke `SharedPreferences`

### Contoh Collection Firestore

Collection pada Firebase Firestore dapat memiliki struktur seperti berikut:

```text
config/
└── app/
    ├── title: "Nama Aplikasi"
    ├── base_url: "https://api.example.com"
    └── maintenance: false
```

Untuk collection dengan banyak dokumen:

```text
users/
├── abc123
│   ├── name: "Ahmad"
│   └── role: "admin"
└── def456
    ├── name: "Budi"
    └── role: "staff"
```

### Mengambil Satu Dokumen

```dart
Future<Map<String, dynamic>?> getConfig() async {
  final doc = await FirebaseFirestore.instance
      .collection('config')
      .doc('app')
      .get();

  if (!doc.exists) {
    return null;
  }

  final data = doc.data() ?? <String, dynamic>{};

  final prefs = await SharedPreferences.getInstance();
  await prefs.setString('app_config', jsonEncode(data));

  return data;
}
```

### Mengambil Seluruh Dokumen dalam Collection

```dart
Future<List<Map<String, dynamic>>> getUsers() async {
  final snapshot = await FirebaseFirestore.instance
      .collection('users')
      .get();

  final users = snapshot.docs.map((doc) {
    return <String, dynamic>{
      'id': doc.id,
      ...doc.data(),
    };
  }).toList();

  final prefs = await SharedPreferences.getInstance();
  await prefs.setString('users', jsonEncode(users));

  return users;
}
```

::: warning Tipe data tidak didukung oleh JSON
Cloud Firestore memiliki tipe data seperti `Timestamp`, `GeoPoint`, atau `DocumentReference` yang tidak selalu dapat langsung dikonversi oleh `jsonEncode`. Konversi tipe tersebut secara manual sebelum menyimpannya ke `SharedPreferences`.
:::

Contoh konversi `Timestamp`:

```dart
final rawData = doc.data();

final data = rawData.map((key, value) {
  if (value is Timestamp) {
    return MapEntry(key, value.toDate().toIso8601String());
  }

  return MapEntry(key, value);
});
```

---

## Mengambil dan Menggunakan Data dari `SharedPreferences`

Data yang disimpan dalam format JSON dapat dibaca kembali menggunakan `jsonDecode`.

```dart
Future<List<Map<String, dynamic>>> getCachedUsers() async {
  final prefs = await SharedPreferences.getInstance();
  final stringData = prefs.getString('users');

  if (stringData == null || stringData.isEmpty) {
    return <Map<String, dynamic>>[];
  }

  final decoded = jsonDecode(stringData) as List;

  return decoded
      .map((item) => Map<String, dynamic>.from(item as Map))
      .toList();
}
```

Untuk menghapus cache:

```dart
Future<void> clearFirestoreCache() async {
  final prefs = await SharedPreferences.getInstance();
  await prefs.remove('users');
  await prefs.remove('app_config');
}
```

Untuk menghapus seluruh data dari `SharedPreferences`:

```dart
await prefs.clear();
```

::: warning Keterbatasan cache
`SharedPreferences` cocok untuk data kecil seperti konfigurasi, token lokal, atau daftar preferensi. Jangan gunakan `SharedPreferences` sebagai database utama atau untuk menyimpan data sensitif. Gunakan `FlutterSecureStorage` untuk data sensitif.
:::

---

## Contoh Alur Lengkap

### 1. Inisialisasi Firebase

```dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );

  runApp(const MyApp());
}
```

### 2. Di dalam aplikasi

```dart
Future<void> loadInitialData() async {
  final firestoreService = FirestoreService();

  // Ambil dari Firestore dan perbarui cache.
  await firestoreService.initFirestore('users');

  // Gunakan data cache tanpa kembali ke Firestore.
  final cachedUsers = await getCachedUsers();

  debugPrint('Jumlah users: ${cachedUsers.length}');
}
```

### 3. Sinkronisasi dengan fallback cache

```dart
Future<List<Map<String, dynamic>>> loadUsers() async {
  final cachedUsers = await getCachedUsers();

  try {
    return await FirestoreService().initFirestore('users');
  } catch (error) {
    // Jika perangkat offline atau Firestore tidak dapat diakses,
    // kembalikan data cache terakhir.
    debugPrint('Gagal sinkronisasi Firestore: $error');
    return cachedUsers;
  }
}
```

::: tip Alur yang direkomendasikan
1. Tampilkan data cache terlebih dahulu agar aplikasi tetap responsif.
2. Sinkronkan data terbaru dari Firestore di latar belakang.
3. Perbarui cache setelah pengambilan berhasil.
4. Gunakan cache sebagai fallback saat perangkat offline.
:::

---

## Troubleshoot

### Firebase belum terinisialisasi

Pesan error umum:

```text
[core/no-app] No Firebase App '[DEFAULT]' has been created
```

Pastikan `Firebase.initializeApp()` dipanggil pada `main()` sebelum `runApp()`.

### File `firebase_options.dart` tidak ditemukan

Pastikan sudah menjalankan:

```bash
flutterfire configure
```

Kemudian import file hasil konfigurasi pada `main.dart`.

### Package `cloud_firestore` gagal di Android

1. Pastikan `google-services.json` sudah berada pada:

```text
android/app/google-services.json
```

2. Pastikan plugin Google Services sudah dikonfigurasi pada:

```gradle
// android/settings.gradle
plugins {
    id "com.google.gms.google-services" version "4.4.2" apply false
}
```

```gradle
// android/app/build.gradle
plugins {
    id "com.google.gms.google-services"
}
```

### Permission jaringan tidak tersedia

Pastikan aplikasi memiliki permission internet. Pada Android, biasanya permission berikut sudah tersedia pada debug build:

```xml
<uses-permission android:name="android.permission.INTERNET" />
```

### Index Firestore belum dibuat

Jika query menggunakan beberapa filter atau `orderBy`, Firestore dapat meminta index komposit. Periksa link index pada pesan error dan buat index melalui Firebase Console.

---

*Dibuat oleh Ahmad Apriliyanto — Frontend Programmer*