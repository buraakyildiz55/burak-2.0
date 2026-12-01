# BURAK AI – unbereitgestellter Worker

Keine Deployment-Automatisierung. Der Code ist nur eine Entwicklungsgrundlage, kein laufender Dienst. Ausschließlich ein persönliches **Workers Free**-Konto ohne Workers Paid oder kostenpflichtige Credits verwenden; Free-Kontingent und Modellzugang vorher im Dashboard prüfen. Keine echten Dateien an den Testdienst senden. Bedingungen der Modelle prüfen und die ggf. erforderliche Meta-Lizenz selbst bestätigen. Die Flag BURAK_FREE_ONLY=confirmed ist keine automatische Billing-Prüfung; bei späterer Kontoänderung sofort deaktivieren. Die Kostensperre beruht auf dem tatsächlich kostenlosen Anbieterplan; kein Code allein garantiert dies für ein bezahltes Konto.

Konfiguration nach ausdrücklicher Nutzerfreigabe: Worker in eigenem Cloudflare-Konto einrichten, AI-Binding, exakten App-Origin prüfen, BURAK_FREE_ONLY nur nach Free-Prüfung auf confirmed setzen, BURAK_ACCESS_TOKEN als Secret (zufällig, mindestens 32 Zeichen) im Cloudflare-Dashboard speichern. Niemals Token in GitHub/Chat/Backup schreiben. Nur nach Freigabe deployen; keinen Paid-Tarif aktivieren. Danach Worker-Adresse und privaten App-Zugangsschlüssel in BURAK 2.0 eingeben, nur für die Sitzung.

REST /chat, /analyze und /transcribe: Origin- und Bearer-Prüfung, begrenzte Eingaben, feste Modelle, keine frei wählbaren URLs, keine automatische Wiederholung, keine Logs persönlicher Daten im Code, kein Paid-Fallback. /analyze akzeptiert bis 4 MiB; JPEG/PNG/WebP und unterstützte Office/PDF/Text-Formate. PPT/PPTX, DOC, HEIC/HEIF vorher selbst umwandeln. Scan-/Schaltplanqualität, Live-Modellantworten und iPhone-Sprache noch zu testen. Kein automatischer Webzugriff. Cloudflare Free: 10.000 Neurons täglich, Rücksetzung 00:00 UTC; Rest im Dashboard, nicht geschätzt. Bei Fehler bleibt Offline-Lernen nutzbar.

Quellen (geprüft 2026-12-01):
- https://developers.cloudflare.com/workers-ai/platform/pricing/
- https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- https://developers.cloudflare.com/workers-ai/guides/tutorials/llama-vision-tutorial/
- https://developers.cloudflare.com/workers-ai/features/markdown-conversion/usage/binding/
- https://developers.cloudflare.com/workers-ai/features/markdown-conversion/supported-formats/

/transcribe nutzt Whisper large-v3-turbo für kurze Audioaufnahmen. Nur nach separater Einwilligung; Roh-Audio bleibt nicht dauerhaft in der App. Modellformat/Live-Kompatibilität mit Safari-Audio noch zu prüfen. Dokumentation: https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/
