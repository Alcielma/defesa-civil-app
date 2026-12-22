describe('Login', () => {
  it('sem sessão, a raiz leva para a tela de login', () => {
    cy.visit('/');
    cy.location('pathname').should('eq', '/login');
    cy.contains('h2', 'Login');
  });

  it('valida o formulário antes de chamar a API', () => {
    cy.visit('/login');
    cy.get('input[placeholder="Digite seu e-mail"]').type('nao-e-email');
    cy.get('input[placeholder="Digite sua senha"]').type('123');
    cy.contains('button', 'Entrar').click();

    cy.contains('E-mail inválido');
    cy.contains('Senha deve ter no mínimo 6 caracteres');
  });
});
