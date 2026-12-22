<?php

use App\Services\ProtocoloService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Protocolo oficial da vistoria, gerado pelo servidor (antes o app montava
 * "ano/id" sozinho). As vistorias que já existem recebem números na ordem em
 * que foram criadas, recomeçando a cada ano.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('protocolo_sequencias', function (Blueprint $table) {
            $table->unsignedSmallInteger('ano')->primary();
            $table->unsignedInteger('ultimo')->default(0);
        });

        Schema::table('formularios', function (Blueprint $table) {
            $table->string('protocolo', 20)->nullable()->unique()->after('chave_envio');
        });

        $ultimoPorAno = [];
        DB::table('formularios')
            ->select(['id', 'created_at'])
            ->orderBy('created_at')
            ->orderBy('id')
            ->each(function ($formulario) use (&$ultimoPorAno) {
                $ano = Carbon::parse($formulario->created_at ?? 'now')
                    ->setTimezone(ProtocoloService::FUSO)
                    ->year;
                $ultimoPorAno[$ano] = ($ultimoPorAno[$ano] ?? 0) + 1;

                DB::table('formularios')
                    ->where('id', $formulario->id)
                    ->update(['protocolo' => ProtocoloService::formatar($ano, $ultimoPorAno[$ano])]);
            });

        foreach ($ultimoPorAno as $ano => $ultimo) {
            DB::table('protocolo_sequencias')->insert(['ano' => $ano, 'ultimo' => $ultimo]);
        }
    }

    public function down(): void
    {
        Schema::table('formularios', function (Blueprint $table) {
            $table->dropUnique(['protocolo']);
            $table->dropColumn('protocolo');
        });

        Schema::dropIfExists('protocolo_sequencias');
    }
};
