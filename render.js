const fs = require('fs')
const path = require('path')
const jsyaml = require('js-yaml')
const Handlebars = require('handlebars')

const ROOT = __dirname
const TEMPLATE = path.join(ROOT, 'src', 'template.hbs')
const DATA = path.join(ROOT, 'src', 'data.yaml')
const STATIC_DIRS = ['css', 'images']
const DIST = path.join(ROOT, 'dist')
const OUTPUT_HTML = path.join(DIST, 'index.html')
const OUTPUT_PDF = path.join(DIST, 'resume.pdf')

const args = new Set(process.argv.slice(2))

const copyStatic = () => {
    for (const dir of STATIC_DIRS) {
        fs.cpSync(path.join(ROOT, dir), path.join(DIST, dir), { recursive: true })
    }
}

const DISPLAY_MODES = ['full', 'brief', 'hidden']

// Builds the view the template needs from the source data.
// Each job has `display`: full (all details), brief (one line), hidden (kept in data, not shown).
const project = data => {
    for (const job of data.experience) {
        job.display = job.display || 'full'
        job.url = job.url || null
        if (!DISPLAY_MODES.includes(job.display)) {
            throw new Error(`${job.position}: display must be one of ${DISPLAY_MODES.join(', ')}, got "${job.display}"`)
        }
    }
    const years = job => job.term.match(/\d{4}|present/g)
    const yearRange = (from, to) => (from === to ? from : `${from} – ${to}`)

    const fullJobs = data.experience.filter(job => job.display === 'full')
    const briefJobs = data.experience
        .filter(job => job.display === 'brief')
        .map(job => {
            const y = years(job)
            return { ...job, years: yearRange(y[0], y[y.length - 1]) }
        })
    const allYears = briefJobs.flatMap(years).filter(y => y !== 'present').map(Number)
    const briefTerm = briefJobs.length ? yearRange(Math.min(...allYears), Math.max(...allYears)) : ''

    return { ...data, fullJobs, briefJobs, hasBriefJobs: briefJobs.length > 0, briefTerm }
}

const render = () => {
    // strict: a placeholder that does not exist in data.yaml fails the build
    const template = Handlebars.compile(fs.readFileSync(TEMPLATE, 'utf8'), { strict: true })
    const data = jsyaml.load(fs.readFileSync(DATA, 'utf8'))
    const html = template(project(data))

    fs.mkdirSync(DIST, { recursive: true })
    fs.writeFileSync(OUTPUT_HTML, html)
    copyStatic()
    console.log(`Rendered ${path.relative(ROOT, OUTPUT_HTML)} (${html.length} bytes)`)
}

const renderPdf = async () => {
    const puppeteer = require('puppeteer')
    // GitHub's Ubuntu runners block the Chrome sandbox (AppArmor), so disable it in CI only
    const browser = await puppeteer.launch({ args: process.env.CI ? ['--no-sandbox'] : [] })
    try {
        const page = await browser.newPage()
        await page.goto('file://' + OUTPUT_HTML, { waitUntil: 'networkidle0' })
        await page.pdf({
            path: OUTPUT_PDF,
            format: 'A4',
            printBackground: true,
            margin: { top: '0.5in', bottom: '0.5in', left: '0.5in', right: '0.5in' },
        })
    } finally {
        await browser.close()
    }
    console.log(`Rendered ${path.relative(ROOT, OUTPUT_PDF)}`)
}

const watch = () => {
    console.log('Watching src/, css/, images/... Press Ctrl+C to quit.')
    let timer = null
    const onChange = (event, filename) => {
        // editors often emit several events per save; render once after they settle
        clearTimeout(timer)
        timer = setTimeout(() => {
            console.log(`${event}: ${filename}`)
            try {
                render()
            } catch (error) {
                console.error(`Rendering failed: ${error.message}`)
            }
        }, 100)
    }
    for (const dir of ['src', ...STATIC_DIRS]) {
        fs.watch(path.join(ROOT, dir), { recursive: true }, onChange)
    }
}

const main = async () => {
    render()
    if (args.has('--pdf')) await renderPdf()
    if (args.has('--watch')) watch()
}

main().catch(error => {
    console.error(error)
    process.exit(1)
})
