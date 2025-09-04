const express = require('express');
const app = express();
const fs = require('fs');
const puppeteer = require('puppeteer');
const cors = require('cors');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// POST /api/generar-pdf  -> body: { "data": "<html>...</html>" }
app.post('/api/generar-pdf', async (req, res) => {
    try {
        const { data } = req.body;
        if (!data) return res.status(400).json({ error: 'Falta el campo "data" con HTML' });

        const browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox'],
            executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
            timeout: 60000
        });

        const page = await browser.newPage();
        await page.setContent(String(data), { waitUntil: 'networkidle0' });

        const pdfPath = 'output.pdf';
        await page.pdf({
            path: pdfPath,
            printBackground: true,
            preferCSSPageSize: true
            // o usa format: 'A4' y margin si lo prefieres
        });

        await browser.close();

        res.download(pdfPath, 'resultado.pdf', (err) => {
            try { if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath); } catch (_) {}
            if (err) console.error(err);
        });
    } catch (err) {
        console.error('Error generando PDF:', err);
        res.status(500).json({ error: 'Error generando el PDF' });
    }
});

const PORT = 3001;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Express en ejecución en el puerto ${PORT}`);
});
