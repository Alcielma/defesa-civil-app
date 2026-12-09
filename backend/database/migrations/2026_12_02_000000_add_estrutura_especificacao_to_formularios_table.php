<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('formularios', function (Blueprint $table) {
            if (!Schema::hasColumn('formularios', 'estrutura_especificacao')) {
                $table->json('estrutura_especificacao')->nullable()->after('estrutura');
            }
        });
    }

    public function down(): void
    {
        Schema::table('formularios', function (Blueprint $table) {
            if (Schema::hasColumn('formularios', 'estrutura_especificacao')) {
                $table->dropColumn('estrutura_especificacao');
            }
        });
    }
};

