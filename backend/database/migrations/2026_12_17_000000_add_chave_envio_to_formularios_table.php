<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Chave gerada pelo app para cada formulário. Se o mesmo envio chegar duas
 * vezes (resposta perdida por timeout + reenvio pela fila offline), o
 * servidor reconhece a chave e não cria uma vistoria duplicada.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('formularios', function (Blueprint $table) {
            if (!Schema::hasColumn('formularios', 'chave_envio')) {
                $table->uuid('chave_envio')->nullable()->after('user_id');
                $table->unique(['user_id', 'chave_envio']);
            }
        });
    }

    public function down(): void
    {
        Schema::table('formularios', function (Blueprint $table) {
            if (Schema::hasColumn('formularios', 'chave_envio')) {
                $table->dropUnique(['user_id', 'chave_envio']);
                $table->dropColumn('chave_envio');
            }
        });
    }
};
