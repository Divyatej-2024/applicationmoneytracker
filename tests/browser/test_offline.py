from playwright.sync_api import Page, expect

def test_offline_reload_keeps_local_transactions(page: Page):
    page.goto("http://127.0.0.1:8080/")
    page.evaluate("navigator.serviceWorker.ready")
    page.reload()
    page.evaluate("localStorage.setItem('money-tracker-transactions', JSON.stringify([{id:'example',type:'income',amount:123,category:'salary',date:'2026-01-01',description:'Offline test'}]))")
    page.reload()
    expect(page.locator("#current-balance")).to_contain_text("123")
    page.context.set_offline(True)
    try:
        page.reload()
        expect(page.locator("#current-balance")).to_contain_text("123")
        expect(page.get_by_text("Offline test", exact=True)).to_be_visible()
    finally:
        page.context.set_offline(False)
