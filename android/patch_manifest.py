"""Tambah izin tulis (Android 8-9), FileProvider, dan 4 widget ke AndroidManifest hasil `tauri android init`."""
import re
import sys

p = sys.argv[1]
s = open(p, encoding="utf-8").read()

# Ikon launcher memakai adaptive icon sendiri (tanpa ic_launcher_round bawaan Tauri).
s = re.sub(r'\s+android:roundIcon="[^"]*"', "", s)

perm = '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />\n    '
if "WRITE_EXTERNAL_STORAGE" not in s:
    s = s.replace("<application", perm + "<application", 1)

prov = (
    '<provider android:name="androidx.core.content.FileProvider" android:authorities="${applicationId}.files" '
    'android:exported="false" android:grantUriPermissions="true">'
    '<meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/file_paths" />'
    "</provider>\n    "
)
if "androidx.core.content.FileProvider" not in s:
    assert "</application>" in s, "AndroidManifest tanpa </application>"
    s = s.replace("</application>", prov + "</application>", 1)

def receiver(cls, label, info):
    return (
        f'<receiver android:name=".{cls}" android:exported="true" android:label="@string/{label}">'
        '<intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>'
        f'<meta-data android:name="android.appwidget.provider" android:resource="@xml/{info}" />'
        "</receiver>\n    "
    )


widgets = (
    receiver("DebtWidget", "widget_debt_name", "debt_widget_info")
    + receiver("SavingsWidget", "widget_savings_name", "savings_widget_info")
    + receiver("MoneyWidget", "widget_money_name", "money_widget_info")
    + receiver("WalletWidget", "widget_wallet_name", "wallet_widget_info")
)
if ".DebtWidget" not in s:
    s = s.replace("</application>", widgets + "</application>", 1)

if ".PelangganWidget" not in s:
    s = s.replace("</application>", receiver("PelangganWidget", "widget_pelanggan_name", "pelanggan_widget_info") + "</application>", 1)

open(p, "w", encoding="utf-8").write(s)
print("manifest dipatch")
