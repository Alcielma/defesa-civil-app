<?php

namespace Tests\Feature;

use App\Models\Formulario;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FormularioChaveEnvioTest extends TestCase
{
    use CriaTabelasFormulario;

    protected function setUp(): void
    {
        parent::setUp();
        $this->criarTabelasFormulario();
    }

    private const CHAVE = '3f0c2a52-8a4e-4d4f-9a8b-2a6c1f7e9d10';

    private function dadosBasicos(array $extra = []): array
    {
        return array_merge([
            'localidade' => 'Centro',
            'titular'    => 'Maria da Silva',
            'endereco'   => 'Rua Principal',
        ], $extra);
    }

    public function test_reenvio_com_a_mesma_chave_nao_duplica_o_formulario(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $primeiro = $this->postJson('/api/formularios', $this->dadosBasicos(['chave_envio' => self::CHAVE]));
        $segundo  = $this->postJson('/api/formularios', $this->dadosBasicos(['chave_envio' => self::CHAVE]));

        $primeiro->assertStatus(201);
        $segundo->assertStatus(200);
        $this->assertSame($primeiro->json('formulario.id'), $segundo->json('formulario.id'));
        $this->assertSame(1, Formulario::count());
    }

    public function test_mesma_chave_de_usuarios_diferentes_cria_formularios_separados(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/formularios', $this->dadosBasicos(['chave_envio' => self::CHAVE]))->assertStatus(201);

        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/formularios', $this->dadosBasicos(['chave_envio' => self::CHAVE]))->assertStatus(201);

        $this->assertSame(2, Formulario::count());
    }

    public function test_envios_sem_chave_continuam_criando_um_formulario_cada(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/formularios', $this->dadosBasicos())->assertStatus(201);
        $this->postJson('/api/formularios', $this->dadosBasicos())->assertStatus(201);

        $this->assertSame(2, Formulario::count());
    }

    public function test_chave_invalida_e_recusada(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/formularios', $this->dadosBasicos(['chave_envio' => 'nao-e-uuid']))
            ->assertStatus(422)
            ->assertJsonValidationErrors('chave_envio');
    }

    /**
     * O app reenvia as fotos de um campo quando a fila retoma um envio
     * interrompido: sem `append`, o reenvio substitui em vez de somar.
     */
    public function test_reenviar_as_fotos_de_um_campo_substitui_em_vez_de_duplicar(): void
    {
        Storage::fake('public');
        Sanctum::actingAs(User::factory()->create());

        $id = $this->postJson('/api/formularios', $this->dadosBasicos(['chave_envio' => self::CHAVE]))
            ->json('formulario.id');

        $enviarFotos = fn () => $this->post("/api/formularios/{$id}/fotos", [
            'imagemLocalizacao' => [
                UploadedFile::fake()->create('a.jpg', 10, 'image/jpeg'),
                UploadedFile::fake()->create('b.jpg', 10, 'image/jpeg'),
            ],
        ])->assertStatus(200);

        $enviarFotos();
        $enviarFotos();

        $fotos = Formulario::findOrFail($id)->fotos['imagemLocalizacao'];
        $this->assertCount(2, $fotos);
        $this->assertCount(2, Storage::disk('public')->allFiles());
    }
}
