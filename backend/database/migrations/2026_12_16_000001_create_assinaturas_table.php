<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assinaturas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('formulario_id')->constrained('formularios')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('papel', 30);
            $table->string('nome_assinante');
            $table->string('matricula', 50)->nullable();
            $table->string('cargo', 100)->nullable();
            $table->string('hash_documento', 64);
            $table->timestamp('assinado_em');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('dispositivo')->nullable();
            $table->timestamps();

            $table->unique(['formulario_id', 'papel']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assinaturas');
    }
};
