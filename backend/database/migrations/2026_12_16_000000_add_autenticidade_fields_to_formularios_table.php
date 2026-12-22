<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('formularios', function (Blueprint $table) {
            if (!Schema::hasColumn('formularios', 'status')) {
                $table->string('status', 30)->default('rascunho')->index()->after('user_id');
            }
            if (!Schema::hasColumn('formularios', 'codigo_verificador')) {
                $table->string('codigo_verificador', 32)->nullable()->unique()->after('fotos');
            }
            if (!Schema::hasColumn('formularios', 'hash_documento')) {
                $table->string('hash_documento', 64)->nullable()->after('codigo_verificador');
            }
            if (!Schema::hasColumn('formularios', 'assinado_em')) {
                $table->timestamp('assinado_em')->nullable()->after('hash_documento');
            }
            if (!Schema::hasColumn('formularios', 'formulario_origem_id')) {
                $table->foreignId('formulario_origem_id')
                    ->nullable()
                    ->after('assinado_em')
                    ->constrained('formularios')
                    ->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('formularios', function (Blueprint $table) {
            if (Schema::hasColumn('formularios', 'formulario_origem_id')) {
                $table->dropConstrainedForeignId('formulario_origem_id');
            }

            $columns = array_values(array_filter(
                ['status', 'codigo_verificador', 'hash_documento', 'assinado_em'],
                fn (string $column) => Schema::hasColumn('formularios', $column)
            ));

            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
