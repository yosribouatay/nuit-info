<?php

namespace App\Controller;

use App\Service\Musee;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

class MuseeController extends AbstractController
{
    public function __construct(private Musee $musee)
    {
    }

    #[Route('/', name: 'entree', methods: ['GET'])]
    public function entree(): Response
    {
        return $this->render('entree.html.twig');
    }

    #[Route('/frise', name: 'frise', methods: ['GET'])]
    public function frise(Request $request): Response
    {
        // Une valeur absente ou invalide affiche toute la frise.
        $annee = filter_var($request->query->all()['annee'] ?? null, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => Musee::DEBUT, 'max_range' => Musee::FIN],
        ]) ?: null;
        $reperes = $this->musee->reperes();

        $prochaine = null;
        if ($annee) {
            foreach (array_keys($reperes) as $a) {
                if ($a > $annee) {
                    $prochaine = $a;
                    break;
                }
            }
        }

        return $this->render('frise.html.twig', [
            'annee' => $annee,
            'prochaine' => $prochaine,
            'reperes' => $reperes,
            'expositions' => $annee ? $this->musee->parAnnee($annee) : $this->musee->expositions(),
            'salles' => $this->musee->salles(),
            'debut' => Musee::DEBUT,
            'fin' => Musee::FIN,
            'repere' => Musee::REPERE,
        ]);
    }

    #[Route('/salles', name: 'salles', methods: ['GET'])]
    public function salles(): Response
    {
        return $this->render('salles.html.twig', ['salles' => $this->musee->salles()]);
    }

    #[Route('/salles/{slug}', name: 'salle', methods: ['GET'])]
    public function salle(string $slug): Response
    {
        $salle = $this->musee->salle($slug) ?? throw $this->createNotFoundException('Salle inconnue.');

        return $this->render('salle.html.twig', [
            'salle' => $salle,
            'expositions' => $this->musee->parSalle($slug),
            'salles' => $this->musee->salles(),
        ]);
    }

    #[Route('/expositions/{slug}', name: 'exposition', methods: ['GET'])]
    public function exposition(string $slug): Response
    {
        $expo = $this->musee->exposition($slug) ?? throw $this->createNotFoundException('Exposition inconnue.');

        return $this->render('exposition.html.twig', [
            'expo' => $expo,
            'salle' => $this->musee->salle($expo['salle']),
            'voisines' => $this->musee->voisines($slug),
        ]);
    }

    #[Route('/histoire', name: 'histoire', methods: ['GET'])]
    public function histoire(): Response
    {
        return $this->render('histoire.html.twig');
    }
}
