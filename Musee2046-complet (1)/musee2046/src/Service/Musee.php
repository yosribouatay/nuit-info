<?php

namespace App\Service;

use Symfony\Component\Yaml\Yaml;

/** Lit le contenu du musée (salles et expositions) depuis data/musee.yaml. */
class Musee
{
    public const DEBUT = 2006;
    public const FIN = 2046;
    /** Année de repère entre le documenté et l'imaginé. */
    public const REPERE = 2026;

    private ?array $contenu = null;

    public function __construct(private string $fichier)
    {
    }

    /** @return array<string, array> */
    public function salles(): array
    {
        return $this->contenu()['salles'];
    }

    public function salle(string $slug): ?array
    {
        return $this->salles()[$slug] ?? null;
    }

    /** Toutes les expositions, triées par année. */
    public function expositions(): array
    {
        return $this->contenu()['expositions'];
    }

    public function exposition(string $slug): ?array
    {
        return $this->expositions()[$slug] ?? null;
    }

    public function parAnnee(int $annee): array
    {
        return array_filter($this->expositions(), fn (array $e) => $e['annee'] === $annee);
    }

    public function parSalle(string $salle): array
    {
        return array_filter($this->expositions(), fn (array $e) => $e['salle'] === $salle);
    }

    /** Pour la frise : année => statuts présents cette année-là. */
    public function reperes(): array
    {
        $reperes = [];
        foreach ($this->expositions() as $e) {
            $reperes[$e['annee']][$e['statut']] = true;
        }

        return $reperes;
    }

    /** Expositions précédente et suivante dans la chronologie. */
    public function voisines(string $slug): array
    {
        $slugs = array_keys($this->expositions());
        $i = array_search($slug, $slugs, true);

        return [
            'avant' => $i > 0 ? $this->exposition($slugs[$i - 1]) : null,
            'apres' => $i < count($slugs) - 1 ? $this->exposition($slugs[$i + 1]) : null,
        ];
    }

    private function contenu(): array
    {
        if (null === $this->contenu) {
            $contenu = Yaml::parseFile($this->fichier);
            foreach ($contenu['expositions'] as $slug => &$e) {
                $e['slug'] = $slug;
            }
            unset($e);
            uasort($contenu['expositions'], fn (array $a, array $b) => $a['annee'] <=> $b['annee']);
            $this->contenu = $contenu;
        }

        return $this->contenu;
    }
}
