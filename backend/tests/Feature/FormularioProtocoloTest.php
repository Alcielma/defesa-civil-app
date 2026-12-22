<?php

namespace Tests\Feature;

use App\Models\Formulario;
use App\Models\User;
use App\Services\ProtocoloService;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FormularioProtocoloTest extends TestCase
{
    use CriaTabelasFormulario;

    protected function setUp(): void
    {
        parent::setUp();
        $this->criarTabelasFormulario();
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function enviar(array $extra = [])
    {
        return $this->postJson('/api/formularios', array_merge([
            'localidade' => 'Centro',
            'titular'    => 'Maria da Silva',
            'endereco'   => 'Rua Principal',
        ], $extra));
    }

    public function test_cada_vistoria_nova_recebe_o_proximo_protocolo_do_ano(): void
    {
        Carbon::setTestNow('2026-05-10 12:00:00');
        Sanctum::actingAs(User::factory()->create());

        $this->enviar()->assertStatus(201)->assertJsonPath('formulario.protocolo', '2026/00001');
        $this->enviar()->assertStatus(201)->assertJsonPath('formulario.protocolo', '2026/00002');
    }

    public function test_a_sequencia_e_unica_entre_agentes(): void
    {
        Carbon::setTestNow('2026-05-10 12:00:00');
        Sanctum::actingAs(User::factory()->create());
        $this->enviar()->assertJsonPath('formulario.protocolo', '2026/00001');

        Sanctum::actingAs(User::factory()->create());
        $this->enviar()->assertJsonPath('formulario.protocolo', '2026/00002');
    }

    public function test_a_numeracao_recomeca_no_ano_novo_pelo_horario_de_pernambuco(): void
    {
        Sanctum::actingAs(User::factory()->create());

        // 23h de 31/12 em Garanhuns já é 02h de 01/01 em UTC: ainda é 2026.
        Carbon::setTestNow('2027-01-01 02:00:00');
        $this->enviar()->assertJsonPath('formulario.protocolo', '2026/00001');

        Carbon::setTestNow('2027-01-01 03:00:00');
        $this->enviar()->assertJsonPath('formulario.protocolo', '2027/00001');
    }

    public function test_reenvio_com_a_mesma_chave_nao_gasta_outro_numero(): void
    {
        Carbon::setTestNow('2026-05-10 12:00:00');
        Sanctum::actingAs(User::factory()->create());
        $chave = '3f0c2a52-8a4e-4d4f-9a8b-2a6c1f7e9d10';

        $this->enviar(['chave_envio' => $chave])->assertJsonPath('formulario.protocolo', '2026/00001');
        $this->enviar(['chave_envio' => $chave])->assertStatus(200)->assertJsonPath('formulario.protocolo', '2026/00001');
        $this->enviar()->assertJsonPath('formulario.protocolo', '2026/00002');
    }

    public function test_o_app_nao_consegue_escolher_nem_alterar_o_protocolo(): void
    {
        Carbon::setTestNow('2026-05-10 12:00:00');
        Sanctum::actingAs(User::factory()->create());

        $id = $this->enviar(['protocolo' => '1999/99999'])
            ->assertJsonPath('formulario.protocolo', '2026/00001')
            ->json('formulario.id');

        $this->putJson("/api/formularios/{$id}", [
            'localidade' => 'Centro',
            'titular'    => 'Maria da Silva',
            'endereco'   => 'Rua Principal',
            'protocolo'  => '1999/99999',
        ])->assertOk();

        $this->assertSame('2026/00001', Formulario::find($id)->protocolo);
    }

    public function test_formato_do_protocolo(): void
    {
        $this->assertSame('2026/00042', ProtocoloService::formatar(2026, 42));
        $this->assertSame('2026/123456', ProtocoloService::formatar(2026, 123456));
    }
}
