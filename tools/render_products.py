import asyncio, json, sys
from playwright.async_api import async_playwright
slugs=[p['slug'] for p in json.load(open('data/products.json'))]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':900,'height':1200})
        pg.on('console',lambda m:print(m.type,m.text) if m.type=='error' else None)
        pg.on('pageerror',lambda e:print('ERR',e))
        for s in slugs:
            await pg.goto(f'http://localhost:8765/render.html?slug={s}')
            await pg.wait_for_function('window.__done===true',timeout=30000)
            await pg.screenshot(path=f'assets/products/{s}.png',omit_background=True)
            print('ok',s)
        await b.close()
asyncio.run(main())
