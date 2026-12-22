<?php

namespace App\Services;

use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

/**
 * Número oficial da vistoria, no formato AAAA/NNNNN (ex: 2026/00042).
 * A sequência recomeça a cada ano e é gerada só no servidor: o app apenas
 * exibe o número que recebe.
 */
class ProtocoloService
{
    /** Garanhuns-PE. O servidor roda em UTC; sem isso, uma vistoria das 21h de 31/12 cairia no ano seguinte. */
    public const FUSO = 'America/Recife';

    public function gerar(?CarbonInterface $quando = null): string
    {
        $ano = ($quando ?? now())->copy()->setTimezone(self::FUSO)->year;

        // Dentro de uma transação maior (ex: a criação do formulário), o lock
        // da linha do ano vale até o commit dela: dois envios simultâneos
        // esperam um pelo outro em vez de pegar o mesmo número, e se a
        // criação falhar o número volta (sem buraco na sequência).
        return DB::transaction(function () use ($ano) {
            DB::table('protocolo_sequencias')->insertOrIgnore(['ano' => $ano, 'ultimo' => 0]);

            $numero = 1 + (int) DB::table('protocolo_sequencias')
                ->where('ano', $ano)
                ->lockForUpdate()
                ->value('ultimo');

            DB::table('protocolo_sequencias')->where('ano', $ano)->update(['ultimo' => $numero]);

            return self::formatar($ano, $numero);
        });
    }

    public static function formatar(int $ano, int $numero): string
    {
        return sprintf('%d/%05d', $ano, $numero);
    }
}
