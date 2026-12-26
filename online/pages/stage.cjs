const fs=require('fs')
fs.cpSync('../public','dist',{recursive:true})
const worker=fs.readFileSync('../src/worker.js','utf8').split(/\r?\n/).slice(1,7).join('\n')
if(!worker.includes("getByName('DiveIn')")||!worker.includes("Origin"))throw Error("Check worker")
fs.writeFileSync('dist/_worker.js',worker)
fs.writeFileSync('dist/_routes.json',JSON.stringify({version:1,include:['/connect'],exclude:[]}))
// Social previews must be available before the browser runs any game code.
fs.copyFileSync('../../docs/login-preview.jpg','dist/login-preview.jpg')
const title='DiveIn Reborn'
const description='Swim through Coral Bay, explore the shipwreck and meet other players in this fan revival of the 2008 underwater MMO. Play free in your browser. No download or account needed.'
const url='https://diveinreborn.pages.dev/'
const image=url+'login-preview.jpg'
const tags=[
 '<title>'+title+'</title>',
 '<meta name="description" content="'+description+'">',
 '<meta name="theme-color" content="#008FBA">',
 '<meta property="og:type" content="website">',
 '<meta property="og:title" content="'+title+'">',
 '<meta property="og:description" content="'+description+'">',
 '<meta property="og:url" content="'+url+'">',
 '<meta property="og:image" content="'+image+'">',
 '<meta property="og:image:type" content="image/jpeg">',
 '<meta property="og:image:width" content="1280">',
 '<meta property="og:image:height" content="670">',
 '<meta property="og:image:alt" content="DiveIn Reborn login screen with a red-haired mermaid in an open shell and the Connect button.">',
 '<meta name="twitter:card" content="summary_large_image">',
 '<meta name="twitter:title" content="'+title+'">',
 '<meta name="twitter:description" content="'+description+'">',
 '<meta name="twitter:image" content="'+image+'">'
]
const html=fs.readFileSync('dist/index.html','utf8')
if(!html.includes('<title>Dive In</title>'))throw Error('Missing game title')
fs.writeFileSync('dist/index.html',html.replace('<title>Dive In</title>',tags.join('\n')))
require('./optimize.cjs')
