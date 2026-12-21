<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Assinatura extends Model
{
    public const PAPEL_ANALISTA = 'analista_tecnico';
    public const PAPEL_CHEFIA = 'chefia_gerente';

    protected $fillable = [
        'formulario_id',
        'user_id',
        'papel',
        'nome_assinante',
        'matricula',
        'cargo',
        'hash_documento',
        'assinado_em',
        'latitude',
        'longitude',
        'ip_address',
        'dispositivo',
    ];

    protected $casts = [
        'assinado_em' => 'datetime',
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    public function formulario(): BelongsTo
    {
        return $this->belongsTo(Formulario::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getPapelLabelAttribute(): string
    {
        return match ($this->papel) {
            self::PAPEL_ANALISTA => 'Analista Técnico',
            self::PAPEL_CHEFIA => 'Chefia / Gerente',
            default => $this->papel,
        };
    }
}
