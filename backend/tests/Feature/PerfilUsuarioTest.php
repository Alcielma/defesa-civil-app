<?php

namespace Tests\Feature;

use App\Models\User;
use Tests\TestCase;

class PerfilUsuarioTest extends TestCase
{
    use CriaTabelasFormulario;

    protected function setUp(): void
    {
        parent::setUp();
        $this->criarTabelasFormulario();
    }

    public function test_conta_nova_e_vistoriador_ativo(): void
    {
        $user = User::factory()->create();

        foreach ([$user, $user->fresh()] as $conta) {
            $this->assertSame(User::PERFIL_VISTORIADOR, $conta->perfil);
            $this->assertTrue($conta->ativo);
            $this->assertFalse($conta->deve_trocar_senha);
            $this->assertFalse($conta->ehAdministrador());
        }

        $this->assertTrue(User::factory()->administrador()->create()->ehAdministrador());
    }

    public function test_login_devolve_o_perfil_do_usuario(): void
    {
        $admin = User::factory()->administrador()->create();

        $this->postJson('/api/login', ['email' => $admin->email, 'password' => 'password'])
            ->assertOk()
            ->assertJsonPath('user.perfil', User::PERFIL_ADMINISTRADOR)
            ->assertJsonPath('user.ativo', true)
            ->assertJsonPath('user.deve_trocar_senha', false)
            ->assertJsonStructure(['token']);
    }

    public function test_login_de_conta_desativada_e_recusado_sem_criar_token(): void
    {
        $user = User::factory()->desativado()->create();

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertForbidden()
            ->assertJsonPath('code', 'conta_desativada')
            ->assertJsonMissingPath('token');

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_conta_desativada_com_senha_errada_recebe_a_mensagem_de_credenciais(): void
    {
        $user = User::factory()->desativado()->create();

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'errada'])
            ->assertUnauthorized()
            ->assertJsonMissingPath('code');
    }

    public function test_token_de_conta_desativada_deixa_de_funcionar(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('app-token')->plainTextToken;

        $this->withToken($token)->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('perfil', User::PERFIL_VISTORIADOR);

        $user->forceFill(['ativo' => false])->save();
        $this->app['auth']->forgetGuards();

        $this->withToken($token)->getJson('/api/user')->assertUnauthorized();
    }

    public function test_cadastro_nao_permite_escolher_o_perfil(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Intruso',
            'email' => 'intruso@example.com',
            'password' => 'segredo123',
            'perfil' => User::PERFIL_ADMINISTRADOR,
            'ativo' => true,
        ])
            ->assertCreated()
            ->assertJsonPath('user.perfil', User::PERFIL_VISTORIADOR);

        $this->assertFalse(User::where('email', 'intruso@example.com')->firstOrFail()->ehAdministrador());
    }
}
