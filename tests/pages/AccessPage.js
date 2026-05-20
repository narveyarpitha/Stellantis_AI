// Page Object Model for Access/Login page
export class AccessPage {
  constructor(page) {
    this.page = page;
    this.passwordInput = page.getByRole('textbox');
    this.goButton = page.getByRole('button', { name: 'GO' });
  }

  async navigate(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    // Wait for password input to be visible
    await this.passwordInput.waitFor({ state: 'visible', timeout: 30000 });
  }

  async enterPassword(password) {
    // Wait for input to be enabled and visible
    await this.passwordInput.waitFor({ state: 'visible', timeout: 30000 });
    await this.passwordInput.click();
    await this.passwordInput.fill(password);
  }

  async clickGo() {
    // Wait for button to be visible and enabled
    await this.goButton.waitFor({ state: 'visible', timeout: 30000 });
    await this.goButton.click();
  }

  async login(url, password) {
    await this.navigate(url);
    await this.enterPassword(password);
    await this.clickGo();
  }

  async isPasswordInputVisible() {
    return await this.passwordInput.isVisible();
  }

  async isGoButtonVisible() {
    return await this.goButton.isVisible();
  }
}
