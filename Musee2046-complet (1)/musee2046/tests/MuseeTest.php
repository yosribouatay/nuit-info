<?php

namespace App\Tests;

use App\Service\Musee;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

class MuseeTest extends WebTestCase
{
    public function testToutesLesPagesRepondent(): void
    {
        $client = static::createClient();
        $musee = new Musee(dirname(__DIR__).'/data/musee.yaml');

        $urls = ['/', '/frise', '/frise?annee=2026', '/salles', '/histoire', '/enquete'];
        foreach (array_keys($musee->salles()) as $slug) {
            $urls[] = "/salles/$slug";
        }
        foreach (array_keys($musee->expositions()) as $slug) {
            $urls[] = "/expositions/$slug";
        }
        foreach ($urls as $url) {
            $client->request('GET', $url);
            self::assertResponseIsSuccessful($url);
        }
    }

    public function testContenuCoherent(): void
    {
        $musee = new Musee(dirname(__DIR__).'/data/musee.yaml');

        foreach ($musee->expositions() as $slug => $e) {
            self::assertFileExists(dirname(__DIR__)."/public/img/$slug.svg");
            self::assertNotNull($musee->salle($e['salle']), $slug);
            foreach (['titre', 'date', 'lieu', 'probleme', 'qui', 'solution', 'impact'] as $champ) {
                self::assertNotEmpty($e[$champ] ?? null, "$slug : $champ");
            }
            if ('reel' === $e['statut']) {
                self::assertLessThanOrEqual(Musee::REPERE, $e['annee'], $slug);
                self::assertNotEmpty($e['sources'] ?? [], "$slug sans source");
            } else {
                self::assertSame('fictif', $e['statut'], $slug);
                self::assertGreaterThan(Musee::REPERE, $e['annee'], $slug);
                self::assertLessThanOrEqual(Musee::FIN, $e['annee'], $slug);
            }
        }
    }

    public function testLaFriseFiltreParAnnee(): void
    {
        $client = static::createClient();

        $client->request('GET', '/frise?annee=2042');
        self::assertSelectorCount(1, '.oeuvre');
        self::assertSelectorTextContains('.oeuvre .titre', 'AquaToit');

        $client->request('GET', '/frise?annee=2030');
        self::assertSelectorTextContains('.vide', '2033');

        foreach (['abc', '1900', '9999'] as $valeur) {
            $client->request('GET', '/frise?annee='.$valeur);
            self::assertResponseIsSuccessful();
        }
        $client->request('GET', '/frise?annee[]=1');
        self::assertResponseIsSuccessful();
    }

    public function testSourcesSeulementPourLeReel(): void
    {
        $client = static::createClient();

        $client->request('GET', '/expositions/m-pesa');
        self::assertSelectorExists('.sources a');
        self::assertSelectorTextContains('.statut', 'Réussite réelle');

        $client->request('GET', '/expositions/aquatoit');
        self::assertSelectorNotExists('.sources');
        self::assertSelectorTextContains('.statut', 'Futur imaginé');
    }

    public function testPageInconnue(): void
    {
        $client = static::createClient();
        $client->request('GET', '/expositions/inconnue');
        self::assertResponseStatusCodeSame(404);
    }

    public function testEnqueteComplete(): void
    {
        $client = static::createClient();
        $client->followRedirects();
        $client->request('GET', '/enquete');

        $this->repondre($client, 'Signaler', ['pieces' => ['invitation', 'carnet']]);
        self::assertSelectorExists('.retour-indice');

        $this->repondre($client, 'Signaler', ['pieces' => ['invitation', 'plaque']]);
        self::assertSelectorExists('.hypotheses');

        $this->repondre($client, 'Vérifier', ['explication' => 'erreur']);
        self::assertSelectorExists('.retour-indice');
        self::assertSelectorNotExists('.resolution');

        $this->repondre($client, 'Vérifier', ['explication' => 'tempete']);
        self::assertSelectorExists('.resolution');

        $client->submitForm('Recommencer l’enquête');
        self::assertSelectorExists('input[type=checkbox]');
    }

    public function testEnqueteRefuseUnJetonInvalide(): void
    {
        $client = static::createClient();
        $client->request('POST', '/enquete', ['_token' => 'faux']);
        self::assertResponseStatusCodeSame(403);
    }

    private function repondre($client, string $bouton, array $donnees): void
    {
        $form = $client->getCrawler()->selectButton($bouton)->form();
        $donnees['_token'] = $form['_token']->getValue();
        $client->request('POST', '/enquete', $donnees);
    }
}
