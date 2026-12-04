<?php

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * L'enquête en deux temps : repérer les deux pièces qui se contredisent,
 * puis choisir l'explication. La progression est gardée en session et la
 * solution reste côté serveur.
 */
class EnqueteController extends AbstractController
{
    private const PIECES = ['invitation', 'plaque', 'carnet'];
    private const CONTRADICTION = ['invitation', 'plaque'];
    private const EXPLICATION = 'tempete';

    #[Route('/enquete', name: 'enquete', methods: ['GET'])]
    public function afficher(Request $request): Response
    {
        return $this->render('enquete.html.twig', [
            'etape' => $request->getSession()->get('enquete', 1),
        ]);
    }

    #[Route('/enquete', name: 'enquete_repondre', methods: ['POST'])]
    public function repondre(Request $request): Response
    {
        $this->verifierJeton($request);
        $session = $request->getSession();
        $etape = $session->get('enquete', 1);
        $donnees = $request->request->all();

        if (1 === $etape) {
            $choix = array_values(array_intersect(self::PIECES, (array) ($donnees['pieces'] ?? [])));
            if ($choix === self::CONTRADICTION) {
                $session->set('enquete', 2);
                $this->addFlash('succes', 'Incohérence signalée : les deux documents annoncent la même inauguration à des dates différentes.');
            } else {
                $this->addFlash('indice', 2 === count($choix)
                    ? 'Ces deux pièces ne se contredisent pas. Comparez les documents qui donnent la date de l’inauguration.'
                    : 'Sélectionnez exactement deux pièces.');
            }
        } elseif (2 === $etape) {
            if (self::EXPLICATION === ($donnees['explication'] ?? null)) {
                $session->set('enquete', 3);
            } else {
                $this->addFlash('indice', 'Cette hypothèse ne colle pas aux pièces. Relisez le carnet du jardin, à partir de mars.');
            }
        }

        return $this->redirectToRoute('enquete', [], Response::HTTP_SEE_OTHER);
    }

    #[Route('/enquete/recommencer', name: 'enquete_recommencer', methods: ['POST'])]
    public function recommencer(Request $request): Response
    {
        $this->verifierJeton($request);
        $request->getSession()->remove('enquete');

        return $this->redirectToRoute('enquete', [], Response::HTTP_SEE_OTHER);
    }

    private function verifierJeton(Request $request): void
    {
        if (!$this->isCsrfTokenValid('enquete', $request->request->all()['_token'] ?? null)) {
            throw $this->createAccessDeniedException('Jeton de sécurité invalide. Rechargez la page.');
        }
    }
}
