name: Recordatorio Semanal CdG

on:
  schedule:
    # Lunes 5:17am hora de Chile (ajusta solo verano/invierno).
    # GitHub suele atrasar las tareas programadas, por eso parte temprano
    # y el paso "Esperar hasta las 8:30" retiene el envío hasta la hora correcta.
    - cron: '17 5 * * 1'
      timezone: 'America/Santiago'
  workflow_dispatch: # correrlo manualmente envía el correo de inmediato

permissions:
  contents: read
  actions: write # solo para el paso "Mantener activo"

jobs:
  send-reminder:
    runs-on: ubuntu-latest
    timeout-minutes: 300
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Instalar dependencias
        run: npm install --no-save nodemailer puppeteer

      # GitHub desactiva las tareas programadas tras 60 días sin cambios en el repositorio
      - name: Mantener activo
        continue-on-error: true
        env:
          GH_TOKEN: ${{ github.token }}
        run: gh api -X PUT "repos/${{ github.repository }}/actions/workflows/weekly-reminder.yml/enable"

      - name: Esperar hasta las 8:30 (hora de Chile)
        if: github.event_name == 'schedule'
        run: |
          objetivo=$(TZ=America/Santiago date -d '08:30' +%s)
          falta=$(( objetivo - $(date +%s) ))
          if [ "$falta" -gt 0 ]; then
            echo "Faltan $falta segundos para las 8:30"
            sleep "$falta"
          else
            echo "Ya pasaron las 8:30: se envía de inmediato"
          fi

      - name: Enviar recordatorio semanal
        env:
          GMAIL_USER: ${{ secrets.GMAIL_USER }}
          GMAIL_PASS: ${{ secrets.GMAIL_PASS }}
          SB_KEY: ${{ secrets.SB_KEY }}
        run: node .github/scripts/send-reminder.js
